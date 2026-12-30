import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import {
  AppError,
  AttemptLimiter,
  DATABASE,
  type Database,
  recordAudit,
} from '../platform/index.js';
import { canonicalPair } from './validation.js';

export type RelationshipState = 'SELF' | 'CONNECTED' | 'REQUEST_SENT' | 'REQUEST_RECEIVED' | 'NONE';

@Injectable()
export class NetworkService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
    @Inject(AttemptLimiter) private readonly limiter: AttemptLimiter,
  ) {}

  async searchPeople(actorId: string, options: { q?: string; skillId?: number; page: number }) {
    const blocked = await this.blockedIds(actorId);
    const excludeIds = [actorId, ...blocked];
    const limit = 20;
    const people = await this.directory.searchActive({
      q: options.q,
      skillId: options.skillId,
      excludeIds,
      limit,
      offset: (options.page - 1) * limit,
    });
    return {
      items: await this.enrichPeople(actorId, people),
    };
  }

  async personSummary(actorId: string, targetId: string) {
    const blocked = await this.blockedIds(actorId);
    if (blocked.has(targetId)) throw AppError.notFound();
    const [connections, followers, following, posts, proofs, projects, completedChallenges, rel] =
      await Promise.all([
        this.connectionIds(targetId),
        this.database
          .selectFrom('connect.follow')
          .select('follower_id')
          .where('following_id', '=', targetId)
          .execute(),
        this.database
          .selectFrom('connect.follow')
          .select('following_id')
          .where('follower_id', '=', targetId)
          .execute(),
        this.database
          .selectFrom('connect.post')
          .select('id')
          .where('author_id', '=', targetId)
          .where('circle_id', 'is', null)
          .execute(),
        this.database
          .selectFrom('connect.skill_proof')
          .select('id')
          .where('user_id', '=', targetId)
          .execute(),
        this.database
          .selectFrom('connect.project_progress')
          .select('id')
          .where('owner_id', '=', targetId)
          .execute(),
        this.database
          .selectFrom('connect.challenge_participation')
          .select('challenge_id')
          .where('user_id', '=', targetId)
          .where('status', '=', 'COMPLETED')
          .execute(),
        this.relationshipWith(actorId, targetId),
      ]);
    return {
      userId: targetId,
      connectionsCount: connections.size,
      followersCount: followers.length,
      followingCount: following.length,
      postsCount: posts.length,
      skillProofsCount: proofs.length,
      projectsCount: projects.length,
      completedChallengesCount: completedChallenges.length,
      relationship: rel.relationship,
      requestId: rel.requestId,
      isFollowing: followers.some((f) => f.follower_id === actorId),
    };
  }

  async listConnections(actorId: string) {
    const ids = [...(await this.connectionIds(actorId))];
    const map = await this.directory.summariesByIds(ids);
    const ordered = ids
      .map((id) => map.get(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    return { items: await this.enrichPeople(actorId, ordered) };
  }

  async listRequests(actorId: string, direction: 'received' | 'sent') {
    const rows = await this.database
      .selectFrom('connect.connection_request')
      .selectAll()
      .where('status', '=', 'PENDING')
      .where(direction === 'received' ? 'recipient_id' : 'sender_id', '=', actorId)
      .orderBy('created_at', 'desc')
      .execute();
    const otherIds = rows.map((r) => (direction === 'received' ? r.sender_id : r.recipient_id));
    const map = await this.directory.summariesByIds(otherIds);
    return {
      items: rows
        .map((r) => {
          const person = map.get(direction === 'received' ? r.sender_id : r.recipient_id);
          if (!person) return null;
          return {
            id: r.id,
            status: r.status,
            direction,
            createdAt: r.created_at.toISOString(),
            person,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    };
  }

  async sendRequest(actorId: string, recipientId: string, traceId: string) {
    if (actorId === recipientId) {
      throw AppError.invalid([
        { field: 'recipientId', message: 'You cannot connect with yourself.' },
      ]);
    }
    await this.limiter.take([{ key: ['connect-req', actorId], most: 30, minutes: 60 }]);
    const blocked = await this.blockedIds(actorId);
    if (blocked.has(recipientId)) throw AppError.notFound();

    const target = await this.directory.summariesByIds([recipientId]);
    if (!target.has(recipientId)) throw AppError.notFound();

    const [low, high] = canonicalPair(actorId, recipientId);
    const alreadyConnected = await this.database
      .selectFrom('connect.connection')
      .select('user_low_id')
      .where('user_low_id', '=', low)
      .where('user_high_id', '=', high)
      .executeTakeFirst();
    if (alreadyConnected) {
      throw new AppError(409, 'ALREADY_CONNECTED', 'You are already connected with this person.');
    }

    const existingPending = await this.database
      .selectFrom('connect.connection_request')
      .selectAll()
      .where('status', '=', 'PENDING')
      .where((eb) =>
        eb.or([
          eb.and([eb('sender_id', '=', actorId), eb('recipient_id', '=', recipientId)]),
          eb.and([eb('sender_id', '=', recipientId), eb('recipient_id', '=', actorId)]),
        ]),
      )
      .executeTakeFirst();
    if (existingPending) {
      if (existingPending.sender_id === recipientId) {
        throw new AppError(
          409,
          'REQUEST_RECEIVED',
          'This person already sent you a request. Accept it from your requests.',
        );
      }
      throw new AppError(409, 'REQUEST_EXISTS', 'A connection request is already pending.');
    }

    const created = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .insertInto('connect.connection_request')
        .values({ sender_id: actorId, recipient_id: recipientId, status: 'PENDING' })
        .returningAll()
        .executeTakeFirstOrThrow();
      await recordAudit(tx, { action: 'CONNECT_REQUEST_SENT', actorId, traceId });
      return row;
    });
    return {
      id: created.id,
      status: created.status,
      direction: 'sent' as const,
      createdAt: created.created_at.toISOString(),
      person: target.get(recipientId)!,
    };
  }

  async respondRequest(
    actorId: string,
    requestId: string,
    nextStatus: 'ACCEPTED' | 'DECLINED' | 'CANCELLED',
    traceId: string,
  ) {
    const row = await this.database
      .selectFrom('connect.connection_request')
      .selectAll()
      .where('id', '=', requestId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    if (row.sender_id !== actorId && row.recipient_id !== actorId) throw AppError.notFound();
    if (row.status !== 'PENDING') {
      throw new AppError(409, 'REQUEST_CLOSED', 'This request is no longer pending.');
    }
    if (nextStatus === 'CANCELLED' && row.sender_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the sender can cancel this request.');
    }
    if ((nextStatus === 'ACCEPTED' || nextStatus === 'DECLINED') && row.recipient_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the recipient can answer this request.');
    }

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('connect.connection_request')
        .set({ status: nextStatus, responded_at: new Date() })
        .where('id', '=', requestId)
        .execute();
      if (nextStatus === 'ACCEPTED') {
        const [low, high] = canonicalPair(row.sender_id, row.recipient_id);
        await tx
          .insertInto('connect.connection')
          .values({ user_low_id: low, user_high_id: high })
          .onConflict((oc) => oc.doNothing())
          .execute();
      }
      await recordAudit(tx, { action: `CONNECT_REQUEST_${nextStatus}`, actorId, traceId });
    });
    return { id: requestId, status: nextStatus };
  }

  async removeConnection(actorId: string, targetId: string) {
    const [low, high] = canonicalPair(actorId, targetId);
    await this.database
      .deleteFrom('connect.connection')
      .where('user_low_id', '=', low)
      .where('user_high_id', '=', high)
      .execute();
  }

  async listFollowing(actorId: string) {
    const rows = await this.database
      .selectFrom('connect.follow')
      .select('following_id')
      .where('follower_id', '=', actorId)
      .orderBy('created_at', 'desc')
      .execute();
    const ids = rows.map((r) => r.following_id);
    const map = await this.directory.summariesByIds(ids);
    const people = ids
      .map((id) => map.get(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    return { items: await this.enrichPeople(actorId, people) };
  }

  async follow(actorId: string, targetId: string) {
    if (actorId === targetId) {
      throw AppError.invalid([{ field: 'userId', message: 'You cannot follow yourself.' }]);
    }
    const blocked = await this.blockedIds(actorId);
    if (blocked.has(targetId)) throw AppError.notFound();
    const exists = await this.directory.summariesByIds([targetId]);
    if (!exists.has(targetId)) throw AppError.notFound();
    await this.database
      .insertInto('connect.follow')
      .values({ follower_id: actorId, following_id: targetId })
      .onConflict((oc) => oc.doNothing())
      .execute();
    return { following: true };
  }

  async unfollow(actorId: string, targetId: string) {
    await this.database
      .deleteFrom('connect.follow')
      .where('follower_id', '=', actorId)
      .where('following_id', '=', targetId)
      .execute();
    return { following: false };
  }

  async block(actorId: string, targetId: string, traceId: string) {
    if (actorId === targetId) {
      throw AppError.invalid([{ field: 'userId', message: 'You cannot block yourself.' }]);
    }
    const [low, high] = canonicalPair(actorId, targetId);
    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('connect.user_block')
        .values({ blocker_id: actorId, blocked_id: targetId })
        .onConflict((oc) => oc.doNothing())
        .execute();
      await tx
        .deleteFrom('connect.connection')
        .where('user_low_id', '=', low)
        .where('user_high_id', '=', high)
        .execute();
      await tx
        .deleteFrom('connect.follow')
        .where((eb) =>
          eb.or([
            eb.and([eb('follower_id', '=', actorId), eb('following_id', '=', targetId)]),
            eb.and([eb('follower_id', '=', targetId), eb('following_id', '=', actorId)]),
          ]),
        )
        .execute();
      await tx
        .updateTable('connect.connection_request')
        .set({ status: 'CANCELLED', responded_at: new Date() })
        .where('status', '=', 'PENDING')
        .where((eb) =>
          eb.or([
            eb.and([eb('sender_id', '=', actorId), eb('recipient_id', '=', targetId)]),
            eb.and([eb('sender_id', '=', targetId), eb('recipient_id', '=', actorId)]),
          ]),
        )
        .execute();
      await recordAudit(tx, { action: 'CONNECT_USER_BLOCKED', actorId, traceId });
    });
    return { blocked: true };
  }

  async unblock(actorId: string, targetId: string) {
    await this.database
      .deleteFrom('connect.user_block')
      .where('blocker_id', '=', actorId)
      .where('blocked_id', '=', targetId)
      .execute();
    return { blocked: false };
  }

  async report(
    actorId: string,
    input: {
      targetType: 'POST' | 'COMMENT' | 'USER' | 'COLLABORATION' | 'SUBMISSION';
      targetId: string;
      reason: 'SPAM' | 'HARASSMENT' | 'MISINFORMATION' | 'INAPPROPRIATE' | 'OTHER';
      details?: string;
    },
    traceId: string,
  ) {
    await this.limiter.take([{ key: ['connect-report', actorId], most: 15, minutes: 60 }]);
    const created = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .insertInto('connect.content_report')
        .values({
          reporter_id: actorId,
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason,
          details: input.details || null,
        })
        .returning(['id', 'status', 'created_at'])
        .executeTakeFirstOrThrow();
      await recordAudit(tx, { action: 'CONNECT_REPORT_CREATED', actorId, traceId });
      return row;
    });
    return { id: created.id, status: created.status, createdAt: created.created_at.toISOString() };
  }

  private async blockedIds(actorId: string): Promise<Set<string>> {
    const rows = await this.database
      .selectFrom('connect.user_block')
      .select(['blocker_id', 'blocked_id'])
      .where((eb) => eb.or([eb('blocker_id', '=', actorId), eb('blocked_id', '=', actorId)]))
      .execute();
    const set = new Set<string>();
    for (const r of rows) set.add(r.blocker_id === actorId ? r.blocked_id : r.blocker_id);
    return set;
  }

  private async connectionIds(userId: string): Promise<Set<string>> {
    const rows = await this.database
      .selectFrom('connect.connection')
      .select(['user_low_id', 'user_high_id'])
      .where((eb) => eb.or([eb('user_low_id', '=', userId), eb('user_high_id', '=', userId)]))
      .execute();
    const set = new Set<string>();
    for (const r of rows) set.add(r.user_low_id === userId ? r.user_high_id : r.user_low_id);
    return set;
  }

  private async relationshipWith(
    actorId: string,
    targetId: string,
  ): Promise<{ relationship: RelationshipState; requestId: string | null }> {
    if (actorId === targetId) return { relationship: 'SELF', requestId: null };
    const [low, high] = canonicalPair(actorId, targetId);
    const connected = await this.database
      .selectFrom('connect.connection')
      .select('user_low_id')
      .where('user_low_id', '=', low)
      .where('user_high_id', '=', high)
      .executeTakeFirst();
    if (connected) return { relationship: 'CONNECTED', requestId: null };
    const pending = await this.database
      .selectFrom('connect.connection_request')
      .select(['id', 'sender_id'])
      .where('status', '=', 'PENDING')
      .where((eb) =>
        eb.or([
          eb.and([eb('sender_id', '=', actorId), eb('recipient_id', '=', targetId)]),
          eb.and([eb('sender_id', '=', targetId), eb('recipient_id', '=', actorId)]),
        ]),
      )
      .executeTakeFirst();
    if (!pending) return { relationship: 'NONE', requestId: null };
    return {
      relationship: pending.sender_id === actorId ? 'REQUEST_SENT' : 'REQUEST_RECEIVED',
      requestId: pending.id,
    };
  }

  private async enrichPeople(
    actorId: string,
    people: Awaited<ReturnType<PublicProfileDirectory['searchActive']>>,
  ) {
    if (people.length === 0) return [];
    const targetIds = people.map((p) => p.id);
    const [myConns, myFollows, pending, allConns] = await Promise.all([
      this.connectionIds(actorId),
      this.database
        .selectFrom('connect.follow')
        .select('following_id')
        .where('follower_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('connect.connection_request')
        .select(['id', 'sender_id', 'recipient_id'])
        .where('status', '=', 'PENDING')
        .where((eb) =>
          eb.or([
            eb.and([eb('sender_id', '=', actorId), eb('recipient_id', 'in', targetIds)]),
            eb.and([eb('recipient_id', '=', actorId), eb('sender_id', 'in', targetIds)]),
          ]),
        )
        .execute(),
      this.database
        .selectFrom('connect.connection')
        .select(['user_low_id', 'user_high_id'])
        .where((eb) =>
          eb.or([eb('user_low_id', 'in', targetIds), eb('user_high_id', 'in', targetIds)]),
        )
        .execute(),
    ]);
    const followSet = new Set(myFollows.map((f) => f.following_id));

    return people.map((person) => {
      let relationship: RelationshipState = 'NONE';
      let requestId: string | null = null;
      if (myConns.has(person.id)) {
        relationship = 'CONNECTED';
      } else {
        const sent = pending.find((r) => r.sender_id === actorId && r.recipient_id === person.id);
        const rec = pending.find((r) => r.sender_id === person.id && r.recipient_id === actorId);
        if (sent) {
          relationship = 'REQUEST_SENT';
          requestId = sent.id;
        } else if (rec) {
          relationship = 'REQUEST_RECEIVED';
          requestId = rec.id;
        }
      }
      const theirConns = new Set<string>();
      for (const c of allConns) {
        if (c.user_low_id === person.id) theirConns.add(c.user_high_id);
        if (c.user_high_id === person.id) theirConns.add(c.user_low_id);
      }
      let mutualConnections = 0;
      for (const id of theirConns) {
        if (myConns.has(id)) mutualConnections += 1;
      }
      return {
        ...person,
        relationship,
        requestId,
        isFollowing: followSet.has(person.id),
        mutualConnections,
      };
    });
  }
}
