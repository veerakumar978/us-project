import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';

@Injectable()
export class CommunityService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listCommunities() {
    const [comms, discs] = await Promise.all([
      this.db
        .selectFrom('learn.community')
        .selectAll()
        .where('is_active', '=', true)
        .orderBy('name', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.discussion')
        .select(['community_id'])
        .where('is_hidden', '=', false)
        .execute(),
    ]);
    const counts = new Map<string, number>();
    for (const d of discs) counts.set(d.community_id, (counts.get(d.community_id) ?? 0) + 1);

    return {
      items: comms.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        communityType: c.community_type,
        isDemo: c.is_demo,
        discussionCount: counts.get(c.id) ?? 0,
      })),
    };
  }

  async listDiscussions(communityId: string, userId: string) {
    const comm = await this.db
      .selectFrom('learn.community')
      .selectAll()
      .where('id', '=', communityId)
      .where('is_active', '=', true)
      .executeTakeFirst();
    if (!comm) throw AppError.notFound();

    const discs = await this.db
      .selectFrom('learn.discussion as d')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'd.author_id')
      .select([
        'd.id',
        'd.post_type',
        'd.title',
        'd.body',
        'd.resource_url',
        'd.is_pinned',
        'd.created_at',
        'p.display_name as author_name',
      ])
      .where('d.community_id', '=', communityId)
      .where('d.is_hidden', '=', false)
      .orderBy('d.is_pinned', 'desc')
      .orderBy('d.created_at', 'desc')
      .execute();

    const discIds = discs.map((d) => d.id);
    const [replies, reactions] =
      discIds.length > 0
        ? await Promise.all([
            this.db
              .selectFrom('learn.discussion_reply as r')
              .leftJoin('identity.user_profile as p', 'p.user_id', 'r.author_id')
              .select([
                'r.id',
                'r.discussion_id',
                'r.body',
                'r.is_instructor_answer',
                'r.created_at',
                'p.display_name as author_name',
              ])
              .where('r.discussion_id', 'in', discIds)
              .where('r.is_hidden', '=', false)
              .orderBy('r.created_at', 'asc')
              .execute(),
            this.db
              .selectFrom('learn.discussion_reaction')
              .select(['discussion_id', 'user_id', 'reaction'])
              .where('discussion_id', 'in', discIds)
              .execute(),
          ])
        : [[], []];

    const repliesByDisc = new Map<string, typeof replies>();
    for (const r of replies) {
      const list = repliesByDisc.get(r.discussion_id) ?? [];
      list.push(r);
      repliesByDisc.set(r.discussion_id, list);
    }

    return {
      community: {
        id: comm.id,
        name: comm.name,
        description: comm.description,
        communityType: comm.community_type,
      },
      items: discs.map((d) => {
        const reacts = reactions.filter((r) => r.discussion_id === d.id);
        return {
          id: d.id,
          postType: d.post_type,
          title: d.title,
          body: d.body,
          resourceUrl: d.resource_url,
          isPinned: d.is_pinned,
          authorName: d.author_name ?? 'Learner',
          createdAt: d.created_at,
          likeCount: reacts.filter((r) => r.reaction === 'LIKE').length,
          likedByMe: reacts.some((r) => r.reaction === 'LIKE' && r.user_id === userId),
          replies: (repliesByDisc.get(d.id) ?? []).map((r) => ({
            id: r.id,
            body: r.body,
            authorName: r.author_name ?? 'Member',
            isInstructorAnswer: r.is_instructor_answer,
            createdAt: r.created_at,
          })),
        };
      }),
    };
  }

  async createDiscussion(
    communityId: string,
    authorId: string,
    input: {
      postType: 'DISCUSSION' | 'QUESTION' | 'ANNOUNCEMENT' | 'RESOURCE';
      title: string;
      body: string;
      resourceUrl?: string | null;
    },
  ) {
    const comm = await this.db
      .selectFrom('learn.community')
      .select('id')
      .where('id', '=', communityId)
      .executeTakeFirst();
    if (!comm) throw AppError.notFound();

    const row = await this.db
      .insertInto('learn.discussion')
      .values({
        community_id: communityId,
        author_id: authorId,
        post_type: input.postType,
        title: input.title,
        body: input.body,
        resource_url: input.resourceUrl ?? null,
      })
      .returning(['id', 'title'])
      .executeTakeFirstOrThrow();
    return row;
  }

  async addReply(discussionId: string, authorId: string, body: string, isInstructor: boolean) {
    const disc = await this.db
      .selectFrom('learn.discussion')
      .select('id')
      .where('id', '=', discussionId)
      .executeTakeFirst();
    if (!disc) throw AppError.notFound();

    return this.db
      .insertInto('learn.discussion_reply')
      .values({
        discussion_id: discussionId,
        author_id: authorId,
        body,
        is_instructor_answer: isInstructor,
      })
      .returning(['id', 'created_at'])
      .executeTakeFirstOrThrow();
  }

  async toggleLike(discussionId: string, userId: string) {
    const existing = await this.db
      .selectFrom('learn.discussion_reaction')
      .select(['discussion_id'])
      .where('discussion_id', '=', discussionId)
      .where('user_id', '=', userId)
      .where('reaction', '=', 'LIKE')
      .executeTakeFirst();

    if (existing) {
      await this.db
        .deleteFrom('learn.discussion_reaction')
        .where('discussion_id', '=', discussionId)
        .where('user_id', '=', userId)
        .where('reaction', '=', 'LIKE')
        .execute();
      return { liked: false };
    }

    await this.db
      .insertInto('learn.discussion_reaction')
      .values({ discussion_id: discussionId, user_id: userId, reaction: 'LIKE' })
      .execute();
    return { liked: true };
  }

  async reportContent(
    reporterId: string,
    input: { targetType: 'DISCUSSION' | 'REPLY'; targetId: string; reason: string },
  ) {
    const row = await this.db
      .insertInto('learn.community_report')
      .values({
        reporter_id: reporterId,
        target_type: input.targetType,
        target_id: input.targetId,
        reason: input.reason,
        status: 'OPEN',
      })
      .returning(['id', 'status'])
      .executeTakeFirstOrThrow();
    return row;
  }

  async adminListReports() {
    const rows = await this.db
      .selectFrom('learn.community_report as r')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'r.reporter_id')
      .select([
        'r.id',
        'r.target_type',
        'r.target_id',
        'r.reason',
        'r.status',
        'r.resolution_notes',
        'r.created_at',
        'p.display_name as reporter_name',
      ])
      .orderBy('r.created_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        status: r.status,
        resolutionNotes: r.resolution_notes,
        reporterName: r.reporter_name ?? 'User',
        createdAt: r.created_at,
      })),
    };
  }

  async adminModerateReport(
    adminId: string,
    reportId: string,
    action: 'HIDDEN' | 'DISMISSED',
    notes: string,
    traceId: string,
  ) {
    const report = await this.db
      .selectFrom('learn.community_report')
      .selectAll()
      .where('id', '=', reportId)
      .executeTakeFirst();
    if (!report) throw AppError.notFound();

    if (action === 'HIDDEN') {
      if (report.target_type === 'DISCUSSION') {
        await this.db
          .updateTable('learn.discussion')
          .set({ is_hidden: true })
          .where('id', '=', report.target_id)
          .execute();
      } else {
        await this.db
          .updateTable('learn.discussion_reply')
          .set({ is_hidden: true })
          .where('id', '=', report.target_id)
          .execute();
      }
    }

    await this.db
      .updateTable('learn.community_report')
      .set({
        status: action,
        reviewed_by: adminId,
        resolution_notes: notes,
        reviewed_at: new Date(),
      })
      .where('id', '=', reportId)
      .execute();

    await recordAudit(this.db, {
      actorId: adminId,
      action: 'LEARN_COMMUNITY_MODERATED',
      detail: action,
      traceId,
    });
    return { reportId, status: action };
  }
}
