import { Inject, Injectable } from '@nestjs/common';
import { PublicProfileDirectory } from '../identity/index.js';
import {
  AppError,
  AttemptLimiter,
  DATABASE,
  type Database,
  recordAudit,
} from '../platform/index.js';
import { classifyLinkHost } from './validation.js';

export type PostType = 'UPDATE' | 'HELP_REQUEST' | 'BUILD_UPDATE' | 'RESOURCE_SHARE' | 'REPOST';
export type ReactionType = 'LIKE' | 'INSIGHTFUL' | 'HELPFUL' | 'CELEBRATE';

@Injectable()
export class PostsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PublicProfileDirectory) private readonly directory: PublicProfileDirectory,
    @Inject(AttemptLimiter) private readonly limiter: AttemptLimiter,
  ) {}

  async listFeed(
    actorId: string,
    query: {
      tab: 'for-you' | 'following' | 'latest';
      type?: PostType;
      helpStatus?: 'OPEN' | 'RESOLVED';
      circleId?: string;
      authorId?: string;
      limit: number;
      cursor?: string;
    },
  ) {
    const blockedIds = await this.blockedSet(actorId);
    const [followingRows, userSkills, userInterests] = await Promise.all([
      this.database
        .selectFrom('connect.follow')
        .select('following_id')
        .where('follower_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('identity.user_skill')
        .select('skill_id')
        .where('user_id', '=', actorId)
        .execute(),
      this.database
        .selectFrom('identity.user_interest')
        .select('interest_id')
        .where('user_id', '=', actorId)
        .execute(),
    ]);
    const followingIds = new Set(followingRows.map((r) => r.following_id));

    let dbQuery = this.database.selectFrom('connect.post as p').selectAll('p');

    if (query.circleId) {
      dbQuery = dbQuery.where('p.circle_id', '=', query.circleId);
    } else if (!query.authorId) {
      dbQuery = dbQuery.where('p.circle_id', 'is', null);
    }
    if (query.authorId) dbQuery = dbQuery.where('p.author_id', '=', query.authorId);
    if (query.type) dbQuery = dbQuery.where('p.post_type', '=', query.type);
    if (query.helpStatus) dbQuery = dbQuery.where('p.help_status', '=', query.helpStatus);
    if (blockedIds.size > 0) dbQuery = dbQuery.where('p.author_id', 'not in', [...blockedIds]);
    if (query.tab === 'following') {
      const allowed = [...followingIds, actorId];
      dbQuery = dbQuery.where('p.author_id', 'in', allowed);
    }
    if (query.cursor) {
      const cursorDate = new Date(query.cursor);
      if (!Number.isNaN(cursorDate.getTime())) {
        dbQuery = dbQuery.where('p.created_at', '<', cursorDate);
      }
    }

    const fetchLimit = query.tab === 'for-you' ? Math.min(60, query.limit * 3) : query.limit + 1;
    const rows = await dbQuery
      .orderBy('p.created_at', 'desc')
      .orderBy('p.id', 'desc')
      .limit(fetchLimit)
      .execute();

    let selected = rows;
    if (query.tab === 'for-you' && !query.circleId && !query.authorId) {
      const skillSet = new Set(userSkills.map((s) => s.skill_id));
      const interestSet = new Set(userInterests.map((i) => i.interest_id));
      const authors = await this.directory.summariesByIds(rows.map((r) => r.author_id));
      selected = [...rows]
        .map((post) => {
          const author = authors.get(post.author_id);
          let score = 0;
          if (followingIds.has(post.author_id)) score += 3;
          if (post.author_id === actorId) score += 1;
          if (post.post_type === 'HELP_REQUEST' && post.help_status === 'OPEN') score += 2;
          if (author) {
            score += author.skills.filter((s) => skillSet.has(s.id)).length * 1.5;
            score += author.interests.filter((i) => interestSet.has(i.id)).length;
          }
          const ageHours = (Date.now() - post.created_at.getTime()) / 3_600_000;
          score += Math.max(0, 4 - ageHours / 18);
          return { post, score };
        })
        .sort(
          (a, b) => b.score - a.score || b.post.created_at.getTime() - a.post.created_at.getTime(),
        )
        .slice(0, query.limit + 1)
        .map((item) => item.post);
    }

    const hasMore = selected.length > query.limit;
    const page = hasMore ? selected.slice(0, query.limit) : selected;
    const items = await this.hydratePosts(actorId, page, followingIds);
    const nextCursor =
      hasMore && page.length > 0 ? page[page.length - 1]!.created_at.toISOString() : null;
    return { items, nextCursor };
  }

  async getById(actorId: string, postId: string) {
    const row = await this.database
      .selectFrom('connect.post')
      .selectAll()
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    const blocked = await this.blockedSet(actorId);
    if (blocked.has(row.author_id)) throw AppError.notFound();
    const followRows = await this.database
      .selectFrom('connect.follow')
      .select('following_id')
      .where('follower_id', '=', actorId)
      .execute();
    const [hydrated] = await this.hydratePosts(
      actorId,
      [row],
      new Set(followRows.map((f) => f.following_id)),
    );
    return hydrated!;
  }

  async create(
    actorId: string,
    input: {
      postType: PostType;
      body: string;
      linkUrl?: string | null;
      linkTitle?: string | null;
      projectId?: string | null;
      circleId?: string | null;
      sharedPostId?: string | null;
      resourceId?: string | null;
    },
    traceId: string,
  ) {
    await this.limiter.take([{ key: ['connect-post', actorId], most: 30, minutes: 60 }]);

    if (input.circleId) {
      const membership = await this.database
        .selectFrom('connect.circle_membership')
        .select('member_role')
        .where('circle_id', '=', input.circleId)
        .where('user_id', '=', actorId)
        .executeTakeFirst();
      if (!membership) {
        throw new AppError(403, 'NOT_ALLOWED', 'Join this circle before posting a discussion.');
      }
    }
    if (input.projectId) {
      const project = await this.database
        .selectFrom('connect.project_progress')
        .select('owner_id')
        .where('id', '=', input.projectId)
        .executeTakeFirst();
      if (!project || project.owner_id !== actorId) {
        throw new AppError(403, 'NOT_ALLOWED', 'You can only post updates to your own project.');
      }
    }
    if (input.sharedPostId) {
      const orig = await this.database
        .selectFrom('connect.post')
        .select('id')
        .where('id', '=', input.sharedPostId)
        .executeTakeFirst();
      if (!orig) throw AppError.notFound();
    }

    const linkUrl = input.linkUrl || null;
    const created = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .insertInto('connect.post')
        .values({
          author_id: actorId,
          circle_id: input.circleId ?? null,
          post_type: input.postType,
          body: input.body,
          link_url: linkUrl,
          link_title: linkUrl ? (input.linkTitle ?? null) : null,
          link_host_type: linkUrl ? classifyLinkHost(linkUrl) : null,
          project_id: input.projectId ?? null,
          shared_post_id: input.sharedPostId ?? null,
          resource_id: input.resourceId ?? null,
          help_status: input.postType === 'HELP_REQUEST' ? 'OPEN' : null,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      if (input.projectId) {
        await tx
          .updateTable('connect.project_progress')
          .set({ updated_at: new Date() })
          .where('id', '=', input.projectId)
          .execute();
      }
      await recordAudit(tx, { action: 'CONNECT_POST_CREATED', actorId, traceId });
      return row;
    });
    return this.getById(actorId, created.id);
  }

  async update(
    actorId: string,
    postId: string,
    patch: {
      body?: string;
      linkUrl?: string | null;
      linkTitle?: string | null;
      helpStatus?: 'OPEN' | 'RESOLVED';
      acceptedCommentId?: string | null;
    },
  ) {
    const existing = await this.database
      .selectFrom('connect.post')
      .selectAll()
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();
    if (existing.author_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only edit your own posts.');
    }
    if (patch.helpStatus !== undefined && existing.post_type !== 'HELP_REQUEST') {
      throw AppError.invalid([
        { field: 'helpStatus', message: 'Only U Help requests have a status.' },
      ]);
    }
    if (patch.acceptedCommentId) {
      const comment = await this.database
        .selectFrom('connect.comment')
        .select('id')
        .where('id', '=', patch.acceptedCommentId)
        .where('post_id', '=', postId)
        .executeTakeFirst();
      if (!comment) {
        throw AppError.invalid([
          { field: 'acceptedCommentId', message: 'Comment not found on this post.' },
        ]);
      }
    }

    const nextLink = patch.linkUrl === undefined ? existing.link_url : patch.linkUrl;
    await this.database
      .updateTable('connect.post')
      .set({
        ...(patch.body === undefined ? {} : { body: patch.body }),
        link_url: nextLink,
        link_title: nextLink
          ? patch.linkTitle === undefined
            ? existing.link_title
            : patch.linkTitle
          : null,
        link_host_type: nextLink ? classifyLinkHost(nextLink) : null,
        ...(patch.helpStatus === undefined ? {} : { help_status: patch.helpStatus }),
        ...(patch.acceptedCommentId === undefined
          ? {}
          : { accepted_comment_id: patch.acceptedCommentId }),
        updated_at: new Date(),
      })
      .where('id', '=', postId)
      .execute();
    return this.getById(actorId, postId);
  }

  async remove(actorId: string, postId: string, traceId: string) {
    const existing = await this.database
      .selectFrom('connect.post')
      .select(['id', 'author_id', 'circle_id'])
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();

    let allowed = existing.author_id === actorId;
    let action: 'CONNECT_POST_DELETED' | 'CONNECT_CIRCLE_POST_MODERATED' = 'CONNECT_POST_DELETED';
    if (!allowed && existing.circle_id) {
      const membership = await this.database
        .selectFrom('connect.circle_membership')
        .select('member_role')
        .where('circle_id', '=', existing.circle_id)
        .where('user_id', '=', actorId)
        .executeTakeFirst();
      if (
        membership &&
        (membership.member_role === 'OWNER' || membership.member_role === 'MODERATOR')
      ) {
        allowed = true;
        action = 'CONNECT_CIRCLE_POST_MODERATED';
      }
    }
    if (!allowed) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only delete your own posts.');
    }

    await this.database.transaction().execute(async (tx) => {
      await tx.deleteFrom('connect.post').where('id', '=', postId).execute();
      await recordAudit(tx, { action, actorId, traceId });
    });
  }

  async react(actorId: string, postId: string, type: ReactionType) {
    const post = await this.database
      .selectFrom('connect.post')
      .select('id')
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!post) throw AppError.notFound();
    await this.database
      .insertInto('connect.reaction')
      .values({ post_id: postId, user_id: actorId, reaction_type: type })
      .onConflict((oc) => oc.columns(['post_id', 'user_id']).doUpdateSet({ reaction_type: type }))
      .execute();
    return this.reactionStats(postId, actorId);
  }

  async unreact(actorId: string, postId: string) {
    await this.database
      .deleteFrom('connect.reaction')
      .where('post_id', '=', postId)
      .where('user_id', '=', actorId)
      .execute();
    return this.reactionStats(postId, actorId);
  }

  async listComments(actorId: string, postId: string) {
    const post = await this.database
      .selectFrom('connect.post')
      .select('id')
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!post) throw AppError.notFound();
    const blocked = await this.blockedSet(actorId);
    let q = this.database.selectFrom('connect.comment').selectAll().where('post_id', '=', postId);
    if (blocked.size > 0) q = q.where('author_id', 'not in', [...blocked]);
    const rows = await q.orderBy('created_at', 'asc').execute();
    const authors = await this.directory.summariesByIds(rows.map((r) => r.author_id));
    return {
      items: rows
        .map((c) => {
          const author = authors.get(c.author_id);
          if (!author) return null;
          return {
            id: c.id,
            postId: c.post_id,
            body: c.body,
            createdAt: c.created_at.toISOString(),
            author,
            canDelete: c.author_id === actorId,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    };
  }

  async addComment(actorId: string, postId: string, body: string) {
    await this.limiter.take([{ key: ['connect-comment', actorId], most: 60, minutes: 60 }]);
    const post = await this.database
      .selectFrom('connect.post')
      .select('id')
      .where('id', '=', postId)
      .executeTakeFirst();
    if (!post) throw AppError.notFound();
    const inserted = await this.database
      .insertInto('connect.comment')
      .values({ post_id: postId, author_id: actorId, body })
      .returningAll()
      .executeTakeFirstOrThrow();
    const authors = await this.directory.summariesByIds([actorId]);
    return {
      id: inserted.id,
      postId: inserted.post_id,
      body: inserted.body,
      createdAt: inserted.created_at.toISOString(),
      author: authors.get(actorId)!,
      canDelete: true,
    };
  }

  async deleteComment(actorId: string, postId: string, commentId: string) {
    const comment = await this.database
      .selectFrom('connect.comment')
      .select(['id', 'author_id'])
      .where('id', '=', commentId)
      .where('post_id', '=', postId)
      .executeTakeFirst();
    if (!comment) throw AppError.notFound();
    if (comment.author_id !== actorId) {
      throw new AppError(403, 'NOT_ALLOWED', 'You can only delete your own comments.');
    }
    await this.database.deleteFrom('connect.comment').where('id', '=', commentId).execute();
  }

  private async reactionStats(postId: string, actorId: string) {
    const rows = await this.database
      .selectFrom('connect.reaction')
      .select(['user_id', 'reaction_type'])
      .where('post_id', '=', postId)
      .execute();
    const mine = rows.find((r) => r.user_id === actorId)?.reaction_type ?? null;
    return { count: rows.length, myReaction: mine };
  }

  private async blockedSet(actorId: string): Promise<Set<string>> {
    const rows = await this.database
      .selectFrom('connect.user_block')
      .select(['blocker_id', 'blocked_id'])
      .where((eb) => eb.or([eb('blocker_id', '=', actorId), eb('blocked_id', '=', actorId)]))
      .execute();
    const set = new Set<string>();
    for (const r of rows) {
      set.add(r.blocker_id === actorId ? r.blocked_id : r.blocker_id);
    }
    return set;
  }

  private async hydratePosts(
    actorId: string,
    rows: {
      id: string;
      author_id: string;
      circle_id: string | null;
      post_type: PostType;
      body: string;
      link_url: string | null;
      link_title: string | null;
      link_host_type: 'YOUTUBE' | 'GITHUB' | 'ARTICLE' | 'OTHER' | null;
      project_id: string | null;
      shared_post_id: string | null;
      help_status: 'OPEN' | 'RESOLVED' | null;
      accepted_comment_id: string | null;
      created_at: Date;
      updated_at: Date;
    }[],
    followingIds: Set<string>,
  ) {
    if (rows.length === 0) return [];
    const postIds = rows.map((r) => r.id);
    const projectIds = [
      ...new Set(rows.map((r) => r.project_id).filter((x): x is string => Boolean(x))),
    ];
    const sharedIds = [
      ...new Set(rows.map((r) => r.shared_post_id).filter((x): x is string => Boolean(x))),
    ];
    const circleIds = [
      ...new Set(rows.map((r) => r.circle_id).filter((x): x is string => Boolean(x))),
    ];

    const [authors, reactions, comments, savedRows, projects, circles, sharedPosts] =
      await Promise.all([
        this.directory.summariesByIds(rows.map((r) => r.author_id)),
        this.database
          .selectFrom('connect.reaction')
          .select(['post_id', 'user_id', 'reaction_type'])
          .where('post_id', 'in', postIds)
          .execute(),
        this.database
          .selectFrom('connect.comment')
          .select('post_id')
          .where('post_id', 'in', postIds)
          .execute(),
        this.database
          .selectFrom('connect.saved_item')
          .select(['id', 'target_id'])
          .where('user_id', '=', actorId)
          .where('item_type', '=', 'POST')
          .where('target_id', 'in', postIds)
          .execute(),
        projectIds.length > 0
          ? this.database
              .selectFrom('connect.project_progress')
              .select(['id', 'title', 'category', 'status', 'cover_theme'])
              .where('id', 'in', projectIds)
              .execute()
          : Promise.resolve([]),
        circleIds.length > 0
          ? this.database
              .selectFrom('connect.circle')
              .select(['id', 'name', 'slug'])
              .where('id', 'in', circleIds)
              .execute()
          : Promise.resolve([]),
        sharedIds.length > 0
          ? this.database
              .selectFrom('connect.post')
              .select(['id', 'author_id', 'body', 'post_type'])
              .where('id', 'in', sharedIds)
              .execute()
          : Promise.resolve([]),
      ]);

    const sharedAuthorMap =
      sharedPosts.length > 0
        ? await this.directory.summariesByIds(sharedPosts.map((s) => s.author_id))
        : new Map();
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const circleMap = new Map(circles.map((c) => [c.id, c]));
    const savedMap = new Map(savedRows.map((s) => [s.target_id!, s.id]));
    const sharedMap = new Map(
      sharedPosts.map((s) => [
        s.id,
        {
          id: s.id,
          body: s.body,
          postType: s.post_type,
          authorName: sharedAuthorMap.get(s.author_id)?.displayName ?? 'Member',
        },
      ]),
    );

    return rows
      .map((post) => {
        const author = authors.get(post.author_id);
        if (!author) return null;
        const postReactions = reactions.filter((r) => r.post_id === post.id);
        const myReaction = postReactions.find((r) => r.user_id === actorId)?.reaction_type ?? null;
        const commentCount = comments.filter((c) => c.post_id === post.id).length;
        const project = post.project_id ? projectMap.get(post.project_id) : undefined;
        const circle = post.circle_id ? circleMap.get(post.circle_id) : undefined;
        return {
          id: post.id,
          postType: post.post_type,
          body: post.body,
          linkUrl: post.link_url,
          linkTitle: post.link_title,
          linkHostType: post.link_host_type,
          helpStatus: post.help_status,
          acceptedCommentId: post.accepted_comment_id,
          createdAt: post.created_at.toISOString(),
          updatedAt: post.updated_at.toISOString(),
          author,
          project: project
            ? {
                id: project.id,
                title: project.title,
                category: project.category,
                status: project.status,
                coverTheme: project.cover_theme,
              }
            : null,
          circle: circle ? { id: circle.id, name: circle.name, slug: circle.slug } : null,
          sharedPost: post.shared_post_id ? (sharedMap.get(post.shared_post_id) ?? null) : null,
          reactionCount: postReactions.length,
          myReaction,
          commentCount,
          isFollowingAuthor: followingIds.has(post.author_id),
          savedItemId: savedMap.get(post.id) ?? null,
          canEdit: post.author_id === actorId,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }
}
