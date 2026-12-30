import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import { AppError, DATABASE, type Database, recordAudit } from '../platform/index.js';
import { likePattern } from './validation.js';

@Injectable()
export class CommunityService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
  ) {}

  /* ── Challenges ── */
  async listChallenges(
    actorId: string,
    filters: { category?: string; difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' },
  ) {
    let q = this.database.selectFrom('connect.challenge').selectAll();
    if (filters.category) q = q.where('category', '=', filters.category);
    if (filters.difficulty) q = q.where('difficulty', '=', filters.difficulty);
    const rows = await q.orderBy('created_at', 'desc').execute();
    const ids = rows.map((r) => r.id);
    const [parts, saved] =
      ids.length > 0
        ? await Promise.all([
            this.database
              .selectFrom('connect.challenge_participation')
              .select(['challenge_id', 'user_id', 'status'])
              .where('challenge_id', 'in', ids)
              .execute(),
            this.database
              .selectFrom('connect.saved_item')
              .select(['id', 'target_id'])
              .where('user_id', '=', actorId)
              .where('item_type', '=', 'CHALLENGE')
              .where('target_id', 'in', ids)
              .execute(),
          ])
        : [[], []];
    const savedMap = new Map(saved.map((s) => [s.target_id!, s.id]));

    return {
      items: rows.map((row) => {
        const list = parts.filter((p) => p.challenge_id === row.id);
        const mine = list.find((p) => p.user_id === actorId);
        return {
          id: row.id,
          slug: row.slug,
          title: row.title,
          description: row.description,
          category: row.category,
          difficulty: row.difficulty,
          isDemo: row.is_demo,
          participantsCount: list.length,
          myStatus: mine?.status ?? null,
          savedItemId: savedMap.get(row.id) ?? null,
        };
      }),
    };
  }

  async getChallenge(actorId: string, id: string) {
    const row = await this.database
      .selectFrom('connect.challenge')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    const [parts, submissions, saved] = await Promise.all([
      this.database
        .selectFrom('connect.challenge_participation')
        .select(['user_id', 'status', 'completed_at'])
        .where('challenge_id', '=', id)
        .execute(),
      this.database
        .selectFrom('connect.challenge_submission')
        .selectAll()
        .where('challenge_id', '=', id)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('connect.saved_item')
        .select('id')
        .where('user_id', '=', actorId)
        .where('item_type', '=', 'CHALLENGE')
        .where('target_id', '=', id)
        .executeTakeFirst(),
    ]);
    const subIds = submissions.map((s) => s.id);
    const feedbackRows =
      subIds.length > 0
        ? await this.database
            .selectFrom('connect.challenge_feedback')
            .selectAll()
            .where('submission_id', 'in', subIds)
            .orderBy('created_at', 'asc')
            .execute()
        : [];
    const authors = await this.directory.summariesByIds([
      ...submissions.map((s) => s.user_id),
      ...feedbackRows.map((f) => f.author_id),
    ]);
    const mine = parts.find((p) => p.user_id === actorId);
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      category: row.category,
      difficulty: row.difficulty,
      instructions: row.instructions,
      isDemo: row.is_demo,
      participantsCount: parts.length,
      myStatus: mine?.status ?? null,
      savedItemId: saved?.id ?? null,
      submissions: submissions.map((s) => ({
        id: s.id,
        submissionUrl: s.submission_url,
        description: s.description,
        createdAt: s.created_at.toISOString(),
        author: authors.get(s.user_id) ?? null,
        feedback: feedbackRows
          .filter((f) => f.submission_id === s.id)
          .map((f) => ({
            id: f.id,
            body: f.body,
            createdAt: f.created_at.toISOString(),
            author: authors.get(f.author_id) ?? null,
          })),
      })),
    };
  }

  async joinChallenge(actorId: string, challengeId: string) {
    const exists = await this.database
      .selectFrom('connect.challenge')
      .select('id')
      .where('id', '=', challengeId)
      .executeTakeFirst();
    if (!exists) throw AppError.notFound();
    await this.database
      .insertInto('connect.challenge_participation')
      .values({ challenge_id: challengeId, user_id: actorId, status: 'IN_PROGRESS' })
      .onConflict((oc) => oc.doNothing())
      .execute();
    return this.getChallenge(actorId, challengeId);
  }

  async submitChallenge(
    actorId: string,
    challengeId: string,
    input: { submissionUrl: string; description: string },
  ) {
    const exists = await this.database
      .selectFrom('connect.challenge')
      .select('id')
      .where('id', '=', challengeId)
      .executeTakeFirst();
    if (!exists) throw AppError.notFound();
    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('connect.challenge_participation')
        .values({
          challenge_id: challengeId,
          user_id: actorId,
          status: 'COMPLETED',
          completed_at: new Date(),
        })
        .onConflict((oc) =>
          oc
            .columns(['challenge_id', 'user_id'])
            .doUpdateSet({ status: 'COMPLETED', completed_at: new Date() }),
        )
        .execute();
      await tx
        .insertInto('connect.challenge_submission')
        .values({
          challenge_id: challengeId,
          user_id: actorId,
          submission_url: input.submissionUrl,
          description: input.description,
        })
        .execute();
    });
    return this.getChallenge(actorId, challengeId);
  }

  async addSubmissionFeedback(actorId: string, submissionId: string, body: string) {
    const sub = await this.database
      .selectFrom('connect.challenge_submission')
      .select('id')
      .where('id', '=', submissionId)
      .executeTakeFirst();
    if (!sub) throw AppError.notFound();
    const row = await this.database
      .insertInto('connect.challenge_feedback')
      .values({ submission_id: submissionId, author_id: actorId, body })
      .returningAll()
      .executeTakeFirstOrThrow();
    const authors = await this.directory.summariesByIds([actorId]);
    return {
      id: row.id,
      body: row.body,
      createdAt: row.created_at.toISOString(),
      author: authors.get(actorId) ?? null,
    };
  }

  async completedChallengesOf(userId: string) {
    const rows = await this.database
      .selectFrom('connect.challenge_participation as cp')
      .innerJoin('connect.challenge as c', 'c.id', 'cp.challenge_id')
      .select(['c.id', 'c.title', 'c.category', 'c.difficulty', 'cp.completed_at'])
      .where('cp.user_id', '=', userId)
      .where('cp.status', '=', 'COMPLETED')
      .orderBy('cp.completed_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        difficulty: r.difficulty,
        completedAt: r.completed_at?.toISOString() ?? null,
      })),
    };
  }

  /* ── Collaboration ── */
  async listCollaborations(
    actorId: string,
    filters: { q?: string; category?: string; skillId?: number; status?: 'OPEN' | 'CLOSED' },
  ) {
    let q = this.database.selectFrom('connect.collaboration as c').selectAll('c');
    if (filters.status) q = q.where('c.status', '=', filters.status);
    if (filters.category) q = q.where('c.category', '=', filters.category);
    if (filters.q?.trim()) {
      const pattern = likePattern(filters.q);
      q = q.where((eb) =>
        eb.or([eb('c.title', 'ilike', pattern), eb('c.description', 'ilike', pattern)]),
      );
    }
    if (filters.skillId) {
      const sid = filters.skillId;
      q = q.where((eb) =>
        eb.exists(
          eb
            .selectFrom('connect.collaboration_skill as cs')
            .select('cs.collaboration_id')
            .whereRef('cs.collaboration_id', '=', 'c.id')
            .where('cs.skill_id', '=', sid),
        ),
      );
    }
    const rows = await q.orderBy('c.created_at', 'desc').execute();
    return { items: await this.hydrateCollaborations(actorId, rows) };
  }

  async getCollaboration(actorId: string, id: string) {
    const row = await this.database
      .selectFrom('connect.collaboration')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    const [hydrated] = await this.hydrateCollaborations(actorId, [row]);
    const isOwner = row.owner_id === actorId;
    const interests = await this.database
      .selectFrom('connect.collaboration_interest')
      .selectAll()
      .where('collaboration_id', '=', id)
      .where((eb) => (isOwner ? eb.val(true) : eb('user_id', '=', actorId)))
      .orderBy('created_at', 'desc')
      .execute();
    const people = await this.directory.summariesByIds(interests.map((i) => i.user_id));
    return {
      ...hydrated!,
      interests: interests.map((i) => ({
        id: i.id,
        message: i.message,
        status: i.status,
        createdAt: i.created_at.toISOString(),
        person: people.get(i.user_id) ?? null,
      })),
    };
  }

  async createCollaboration(
    actorId: string,
    input: {
      title: string;
      description: string;
      category: string;
      availabilityNote: string;
      skillIds: number[];
    },
  ) {
    const created = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .insertInto('connect.collaboration')
        .values({
          owner_id: actorId,
          title: input.title,
          description: input.description,
          category: input.category,
          availability_note: input.availabilityNote,
          status: 'OPEN',
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      if (input.skillIds.length > 0) {
        const added = await tx
          .insertInto('connect.collaboration_skill')
          .columns(['collaboration_id', 'skill_id'])
          .expression((eb) =>
            eb
              .selectFrom('identity.skill')
              .select((e) => [
                e.val(row.id).$castTo<string>().as('collaboration_id'),
                'id as skill_id',
              ])
              .where('id', 'in', input.skillIds),
          )
          .returning('skill_id')
          .execute();
        if (added.length !== input.skillIds.length) {
          throw AppError.invalid([
            { field: 'skillIds', message: 'Choose skills from the list only.' },
          ]);
        }
      }
      return row;
    });
    return this.getCollaboration(actorId, created.id);
  }

  async updateCollaboration(
    actorId: string,
    id: string,
    patch: { status?: 'OPEN' | 'CLOSED'; title?: string; description?: string },
  ) {
    const existing = await this.database
      .selectFrom('connect.collaboration')
      .select(['id', 'owner_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.owner_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the owner can update this collaboration.');
    }
    await this.database
      .updateTable('connect.collaboration')
      .set({ ...patch, updated_at: new Date() })
      .where('id', '=', id)
      .execute();
    return this.getCollaboration(actorId, id);
  }

  async deleteCollaboration(actorId: string, id: string) {
    const existing = await this.database
      .selectFrom('connect.collaboration')
      .select(['id', 'owner_id'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.owner_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the owner can delete this collaboration.');
    }
    await this.database.deleteFrom('connect.collaboration').where('id', '=', id).execute();
  }

  async expressInterest(actorId: string, collaborationId: string, message: string) {
    const collab = await this.database
      .selectFrom('connect.collaboration')
      .select(['id', 'owner_id', 'status'])
      .where('id', '=', collaborationId)
      .executeTakeFirst();
    if (!collab) throw AppError.notFound();
    if (collab.owner_id === actorId) {
      throw new AppError(409, 'OWN_COLLABORATION', 'You own this collaboration request.');
    }
    if (collab.status !== 'OPEN') {
      throw new AppError(409, 'COLLABORATION_CLOSED', 'This collaboration is no longer open.');
    }
    await this.database
      .insertInto('connect.collaboration_interest')
      .values({ collaboration_id: collaborationId, user_id: actorId, message, status: 'PENDING' })
      .onConflict((oc) =>
        oc
          .columns(['collaboration_id', 'user_id'])
          .doUpdateSet({ message, status: 'PENDING', responded_at: null }),
      )
      .execute();
    return this.getCollaboration(actorId, collaborationId);
  }

  async respondInterest(
    actorId: string,
    collaborationId: string,
    interestId: string,
    status: 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN',
    traceId: string,
  ) {
    const collab = await this.database
      .selectFrom('connect.collaboration')
      .select(['id', 'owner_id'])
      .where('id', '=', collaborationId)
      .executeTakeFirst();
    if (!collab) throw AppError.notFound();
    const interest = await this.database
      .selectFrom('connect.collaboration_interest')
      .selectAll()
      .where('id', '=', interestId)
      .where('collaboration_id', '=', collaborationId)
      .executeTakeFirst();
    if (!interest) throw AppError.notFound();
    if (status === 'WITHDRAWN' && interest.user_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the applicant can withdraw.');
    }
    if ((status === 'ACCEPTED' || status === 'DECLINED') && collab.owner_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'Only the owner can review interest requests.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('connect.collaboration_interest')
        .set({ status, responded_at: new Date() })
        .where('id', '=', interestId)
        .execute();
      await recordAudit(tx, { action: `CONNECT_COLLAB_${status}`, actorId, traceId });
    });
    return this.getCollaboration(actorId, collaborationId);
  }

  /* ── U Circles ── */
  async listCircles(actorId: string, q?: string) {
    let db = this.database.selectFrom('connect.circle').selectAll();
    if (q?.trim()) {
      const pattern = likePattern(q);
      db = db.where((eb) =>
        eb.or([
          eb('name', 'ilike', pattern),
          eb('description', 'ilike', pattern),
          eb('category', 'ilike', pattern),
        ]),
      );
    }
    const rows = await db.orderBy('name', 'asc').execute();
    const ids = rows.map((r) => r.id);
    const [members, posts] =
      ids.length > 0
        ? await Promise.all([
            this.database
              .selectFrom('connect.circle_membership')
              .select(['circle_id', 'user_id', 'member_role'])
              .where('circle_id', 'in', ids)
              .execute(),
            this.database
              .selectFrom('connect.post')
              .select('circle_id')
              .where('circle_id', 'in', ids)
              .execute(),
          ])
        : [[], []];
    return {
      items: rows.map((c) => {
        const list = members.filter((m) => m.circle_id === c.id);
        const mine = list.find((m) => m.user_id === actorId);
        return {
          id: c.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          category: c.category,
          membersCount: list.length,
          postsCount: posts.filter((p) => p.circle_id === c.id).length,
          myRole: mine?.member_role ?? null,
        };
      }),
    };
  }

  async getCircle(actorId: string, id: string) {
    const circle = await this.database
      .selectFrom('connect.circle')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    if (!circle) throw AppError.notFound();
    const members = await this.database
      .selectFrom('connect.circle_membership')
      .select(['user_id', 'member_role', 'joined_at'])
      .where('circle_id', '=', id)
      .orderBy('joined_at', 'asc')
      .execute();
    const people = await this.directory.summariesByIds(members.map((m) => m.user_id));
    const mine = members.find((m) => m.user_id === actorId);
    return {
      id: circle.id,
      slug: circle.slug,
      name: circle.name,
      description: circle.description,
      category: circle.category,
      membersCount: members.length,
      myRole: mine?.member_role ?? null,
      members: members
        .map((m) => {
          const person = people.get(m.user_id);
          if (!person) return null;
          return { ...person, memberRole: m.member_role, joinedAt: m.joined_at.toISOString() };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    };
  }

  async joinCircle(actorId: string, circleId: string) {
    const exists = await this.database
      .selectFrom('connect.circle')
      .select('id')
      .where('id', '=', circleId)
      .executeTakeFirst();
    if (!exists) throw AppError.notFound();
    await this.database
      .insertInto('connect.circle_membership')
      .values({ circle_id: circleId, user_id: actorId, member_role: 'MEMBER' })
      .onConflict((oc) => oc.doNothing())
      .execute();
    return this.getCircle(actorId, circleId);
  }

  async leaveCircle(actorId: string, circleId: string) {
    await this.database
      .deleteFrom('connect.circle_membership')
      .where('circle_id', '=', circleId)
      .where('user_id', '=', actorId)
      .execute();
    return { joined: false };
  }

  /* ── Opportunities (explainable rule-based + honest module previews) ── */
  async listOpportunities(actorId: string) {
    const [mySkills, myInterests, collabs, challenges, helpPosts] = await Promise.all([
      this.database
        .selectFrom('identity.user_skill as us')
        .innerJoin('identity.skill as s', 's.id', 'us.skill_id')
        .select(['s.id', 's.name'])
        .where('us.user_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('identity.user_interest as ui')
        .innerJoin('identity.interest as i', 'i.id', 'ui.interest_id')
        .select(['i.id', 'i.name'])
        .where('ui.user_id', '=', actorId)
        .execute(),
      this.listCollaborations(actorId, { status: 'OPEN' }),
      this.listChallenges(actorId, {}),
      this.database
        .selectFrom('connect.post')
        .select(['id', 'body', 'created_at'])
        .where('post_type', '=', 'HELP_REQUEST')
        .where('help_status', '=', 'OPEN')
        .where('circle_id', 'is', null)
        .orderBy('created_at', 'desc')
        .limit(4)
        .execute(),
    ]);
    const mySkillIds = new Set(mySkills.map((s) => s.id));
    const interestNames = myInterests.map((i) => i.name.toLowerCase());

    const live = [
      ...collabs.items.map((c) => {
        const matched = c.skills.filter((s) => mySkillIds.has(s.id)).map((s) => s.name);
        return {
          id: `collab-${c.id}`,
          kind: 'COLLABORATION' as const,
          title: c.title,
          summary: c.description.slice(0, 160),
          meta: c.category,
          to: `/connect/collaboration/${c.id}`,
          matchReasons:
            matched.length > 0
              ? matched.map((m) => `Matches skill: ${m}`)
              : ['Open peer collaboration'],
          simulated: false,
          score: matched.length * 3 + 1,
        };
      }),
      ...challenges.items.slice(0, 4).map((c) => {
        const hit = interestNames.find((i) => c.category.toLowerCase().includes(i));
        return {
          id: `challenge-${c.id}`,
          kind: 'CHALLENGE' as const,
          title: c.title,
          summary: c.description.slice(0, 160),
          meta: `${c.category} · ${c.difficulty}`,
          to: `/connect/challenges/${c.id}`,
          matchReasons: hit ? [`Matches interest: ${hit}`] : ['Hands-on SkillProof practice'],
          simulated: false,
          score: hit ? 3 : 1,
        };
      }),
      ...helpPosts.map((p) => ({
        id: `help-${p.id}`,
        kind: 'U_HELP' as const,
        title: p.body.slice(0, 72) + (p.body.length > 72 ? '…' : ''),
        summary: p.body.slice(0, 150),
        meta: 'Open help request',
        to: `/connect/posts/${p.id}`,
        matchReasons: ['Needs community answer'],
        simulated: false,
        score: 2,
      })),
    ].sort((a, b) => b.score - a.score);

    const previews = [
      {
        id: 'preview-freelance-1',
        kind: 'FREELANCE_PREVIEW' as const,
        title: 'Accessibility refresh for a neighborhood bakery site',
        summary:
          'Preview of U Freelancing — formal projects, proposals, and milestones arrive in Step 11.',
        meta: 'U Freelancing · Preview',
        to: '/freelancing',
        matchReasons: ['Preview from U Freelancing'],
        simulated: true,
        score: 0,
      },
      {
        id: 'preview-learn-1',
        kind: 'LEARNING_PREVIEW' as const,
        title: 'Practical React & TypeScript architecture guide',
        summary:
          'Preview of U Learn — full course catalogue and saved learning links arrive in Step 12.',
        meta: 'U Learn · Preview',
        to: '/learn',
        matchReasons: ['Preview from U Learn'],
        simulated: true,
        score: 0,
      },
      {
        id: 'preview-job-1',
        kind: 'JOB_PREVIEW' as const,
        title: 'Frontend Product Engineer (Remote, US)',
        summary:
          'Preview of Unified Job Dashboard — job search and application tracking arrive in Step 13.',
        meta: 'Jobs · Preview',
        to: '/jobs',
        matchReasons: ['Preview from Jobs'],
        simulated: true,
        score: 0,
      },
    ];

    return { items: [...live, ...previews] };
  }

  /* ── Saved Items ── */
  async listSaved(
    actorId: string,
    type?: 'POST' | 'CHALLENGE' | 'COLLABORATION' | 'RESOURCE' | 'EXTERNAL_LINK',
  ) {
    let q = this.database
      .selectFrom('connect.saved_item')
      .selectAll()
      .where('user_id', '=', actorId);
    if (type) q = q.where('item_type', '=', type);
    const rows = await q.orderBy('created_at', 'desc').execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        itemType: r.item_type,
        targetId: r.target_id,
        externalUrl: r.external_url,
        title: r.title,
        note: r.note,
        createdAt: r.created_at.toISOString(),
      })),
    };
  }

  async saveItem(
    actorId: string,
    input: {
      itemType: 'POST' | 'CHALLENGE' | 'COLLABORATION' | 'RESOURCE' | 'EXTERNAL_LINK';
      targetId?: string | null;
      externalUrl?: string | null;
      title: string;
      note?: string | null;
    },
  ) {
    if (input.targetId) {
      const existing = await this.database
        .selectFrom('connect.saved_item')
        .selectAll()
        .where('user_id', '=', actorId)
        .where('item_type', '=', input.itemType)
        .where('target_id', '=', input.targetId)
        .executeTakeFirst();
      if (existing) {
        return {
          id: existing.id,
          itemType: existing.item_type,
          targetId: existing.target_id,
          externalUrl: existing.external_url,
          title: existing.title,
          note: existing.note,
          createdAt: existing.created_at.toISOString(),
        };
      }
    }
    const row = await this.database
      .insertInto('connect.saved_item')
      .values({
        user_id: actorId,
        item_type: input.itemType,
        target_id: input.targetId ?? null,
        external_url: input.externalUrl || null,
        title: input.title,
        note: input.note || null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return {
      id: row.id,
      itemType: row.item_type,
      targetId: row.target_id,
      externalUrl: row.external_url,
      title: row.title,
      note: row.note,
      createdAt: row.created_at.toISOString(),
    };
  }

  async deleteSaved(actorId: string, id: string) {
    const row = await this.database
      .deleteFrom('connect.saved_item')
      .where('id', '=', id)
      .where('user_id', '=', actorId)
      .returning('id')
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
  }

  private async hydrateCollaborations(
    actorId: string,
    rows: {
      id: string;
      owner_id: string;
      title: string;
      description: string;
      category: string;
      availability_note: string;
      status: 'OPEN' | 'CLOSED';
      created_at: Date;
      updated_at: Date;
    }[],
  ) {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);
    const [owners, skillRows, interestRows, savedRows] = await Promise.all([
      this.directory.summariesByIds(rows.map((r) => r.owner_id)),
      this.database
        .selectFrom('connect.collaboration_skill as cs')
        .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
        .select(['cs.collaboration_id', 's.id', 's.name'])
        .where('cs.collaboration_id', 'in', ids)
        .execute(),
      this.database
        .selectFrom('connect.collaboration_interest')
        .select(['collaboration_id', 'user_id', 'status'])
        .where('collaboration_id', 'in', ids)
        .execute(),
      this.database
        .selectFrom('connect.saved_item')
        .select(['id', 'target_id'])
        .where('user_id', '=', actorId)
        .where('item_type', '=', 'COLLABORATION')
        .where('target_id', 'in', ids)
        .execute(),
    ]);
    const savedMap = new Map(savedRows.map((s) => [s.target_id!, s.id]));
    return rows.map((r) => {
      const interests = interestRows.filter((i) => i.collaboration_id === r.id);
      const mine = interests.find((i) => i.user_id === actorId);
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        category: r.category,
        availabilityNote: r.availability_note,
        status: r.status,
        createdAt: r.created_at.toISOString(),
        owner: owners.get(r.owner_id) ?? null,
        skills: skillRows
          .filter((s) => s.collaboration_id === r.id)
          .map(({ id, name }) => ({ id, name })),
        interestsCount: interests.filter((i) => i.status !== 'WITHDRAWN').length,
        myInterestStatus: mine?.status ?? null,
        isOwner: r.owner_id === actorId,
        savedItemId: savedMap.get(r.id) ?? null,
      };
    });
  }
}
