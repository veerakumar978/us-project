import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { ChatContextAdapter } from '../integrations/chat-context.adapter.js';
import { ChatEventsService } from '../realtime/chat-events.service.js';

@Injectable()
export class ChatMessagingService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(ChatEventsService) private readonly events: ChatEventsService,
    @Inject(ChatContextAdapter) private readonly context: ChatContextAdapter,
  ) {}

  /** Strict server-side membership gate. Removed/declined members get 404. */
  async requireMembership(conversationId: string, userId: string, allowPending = false) {
    const member = await this.db
      .selectFrom('chat.conversation_member')
      .selectAll()
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', userId)
      .where('removed_at', 'is', null)
      .executeTakeFirst();

    if (!member) throw AppError.notFound();
    if (!allowPending && member.request_status !== 'ACCEPTED') {
      throw AppError.notAllowed();
    }
    return member;
  }

  async getActiveMemberIds(conversationId: string): Promise<string[]> {
    const rows = await this.db
      .selectFrom('chat.conversation_member')
      .select('user_id')
      .where('conversation_id', '=', conversationId)
      .where('removed_at', 'is', null)
      .where('request_status', '=', 'ACCEPTED')
      .execute();
    return rows.map((r) => r.user_id);
  }

  private async isBlockedEitherWay(a: string, b: string): Promise<boolean> {
    const hit = await this.db
      .selectFrom('chat.user_block')
      .select('blocker_id')
      .where((eb) =>
        eb.or([
          eb.and([eb('blocker_id', '=', a), eb('blocked_id', '=', b)]),
          eb.and([eb('blocker_id', '=', b), eb('blocked_id', '=', a)]),
        ]),
      )
      .executeTakeFirst();
    return Boolean(hit);
  }

  async listDirectory(userId: string, q?: string) {
    const term = q?.trim().toLowerCase() ?? '';
    const rows = await this.db
      .selectFrom('identity.users as u')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .leftJoin('chat.user_presence as pr', 'pr.user_id', 'u.id')
      .leftJoin('chat.user_privacy_setting as pv', 'pv.user_id', 'u.id')
      .select([
        'u.id',
        'p.display_name',
        'p.headline',
        'pr.status as presence_status',
        'pr.last_seen_at',
        'pv.show_online',
        'pv.show_last_seen',
      ])
      .where('u.status', '=', 'ACTIVE')
      .where('u.id', '<>', userId)
      .orderBy('p.display_name', 'asc')
      .limit(60)
      .execute();

    const filtered = term
      ? rows.filter(
          (r) =>
            r.display_name.toLowerCase().includes(term) ||
            (r.headline ?? '').toLowerCase().includes(term),
        )
      : rows;

    const badges = await this.context.getVerifiedBadgesForUsers(filtered.map((r) => r.id));

    return {
      items: filtered.map((r) => ({
        userId: r.id,
        displayName: r.display_name,
        headline: r.headline,
        badges: badges.get(r.id) ?? [],
        onlineStatus: r.show_online === false ? 'HIDDEN' : (r.presence_status ?? 'OFFLINE'),
        lastSeenAt: r.show_last_seen === false ? null : (r.last_seen_at ?? null),
      })),
    };
  }

  async getHomeSummary(userId: string) {
    const [convs, meetings, saved, pendingActions] = await Promise.all([
      this.listConversations(userId, {}),
      this.db
        .selectFrom('chat.meeting as m')
        .leftJoin('chat.meeting_participant as mp', (j) =>
          j.onRef('mp.meeting_id', '=', 'm.id').on('mp.user_id', '=', userId),
        )
        .select(['m.id', 'm.title', 'm.starts_at', 'm.ends_at', 'm.status'])
        .where((eb) => eb.or([eb('m.host_id', '=', userId), eb('mp.user_id', '=', userId)]))
        .where('m.status', '=', 'SCHEDULED')
        .where('m.starts_at', '>', new Date())
        .orderBy('m.starts_at', 'asc')
        .limit(5)
        .execute(),
      this.db
        .selectFrom('chat.saved_message')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.action_message as a')
        .innerJoin('chat.conversation_member as m', 'm.conversation_id', 'a.conversation_id')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .where('m.user_id', '=', userId)
        .where('m.removed_at', 'is', null)
        .where('m.request_status', '=', 'ACCEPTED')
        .where('a.status', '=', 'PENDING')
        .executeTakeFirst(),
    ]);

    return {
      counts: {
        totalConversations: convs.items.length,
        unreadConversations: convs.items.filter((c) => c.unreadCount > 0).length,
        pinnedConversations: convs.items.filter((c) => c.isPinned).length,
        workrooms: convs.items.filter((c) => c.kind === 'WORKROOM').length,
        messageRequests: convs.requests.length,
        savedMessages: Number(saved?.cnt ?? 0),
        pendingActions: Number(pendingActions?.cnt ?? 0),
      },
      recentConversations: convs.items.slice(0, 8),
      upcomingMeetings: meetings.map((m) => ({
        id: m.id,
        title: m.title,
        startsAt: m.starts_at,
        endsAt: m.ends_at,
        status: m.status,
      })),
      integrations: this.context.getIntegrationStatuses(),
    };
  }

  async listConversations(userId: string, query: Record<string, unknown>) {
    const kind = typeof query.kind === 'string' ? query.kind : '';
    const filter = typeof query.filter === 'string' ? query.filter : 'ALL';

    const rows = await this.db
      .selectFrom('chat.conversation_member as cm')
      .innerJoin('chat.conversation as c', 'c.id', 'cm.conversation_id')
      .select([
        'c.id',
        'c.kind',
        'c.workroom_type',
        'c.channel_visibility',
        'c.title',
        'c.description',
        'c.priority_category',
        'c.context_module',
        'c.context_type',
        'c.context_id',
        'c.context_title',
        'c.context_status',
        'c.context_url',
        'c.last_message_at',
        'c.is_demo',
        'cm.member_role',
        'cm.request_status',
        'cm.is_muted',
        'cm.is_archived',
        'cm.is_pinned',
        'cm.is_starred',
        'cm.is_important',
        'cm.last_read_at',
      ])
      .where('cm.user_id', '=', userId)
      .where('cm.removed_at', 'is', null)
      .where('cm.request_status', 'in', ['ACCEPTED', 'PENDING'])
      .orderBy('cm.is_pinned', 'desc')
      .orderBy('c.last_message_at', 'desc')
      .execute();

    const convIds = rows.map((r) => r.id);
    const [members, lastMsgs, unreadRows] =
      convIds.length > 0
        ? await Promise.all([
            this.db
              .selectFrom('chat.conversation_member as m')
              .innerJoin('identity.user_profile as p', 'p.user_id', 'm.user_id')
              .select(['m.conversation_id', 'm.user_id', 'p.display_name'])
              .where('m.conversation_id', 'in', convIds)
              .where('m.removed_at', 'is', null)
              .execute(),
            this.db
              .selectFrom('chat.message')
              .select(['id', 'conversation_id', 'body', 'message_type', 'created_at', 'deleted_at'])
              .where('conversation_id', 'in', convIds)
              .orderBy('created_at', 'desc')
              .execute(),
            this.db
              .selectFrom('chat.message')
              .select(['conversation_id', 'created_at', 'sender_id'])
              .where('conversation_id', 'in', convIds)
              .where('deleted_at', 'is', null)
              .execute(),
          ])
        : [[], [], []];

    const membersByConv = new Map<string, typeof members>();
    for (const m of members) {
      const list = membersByConv.get(m.conversation_id) ?? [];
      list.push(m);
      membersByConv.set(m.conversation_id, list);
    }

    const lastMsgMap = new Map<string, (typeof lastMsgs)[number]>();
    for (const msg of lastMsgs) {
      if (!lastMsgMap.has(msg.conversation_id)) lastMsgMap.set(msg.conversation_id, msg);
    }

    const mapRow = (r: (typeof rows)[number]) => {
      const convMembers = membersByConv.get(r.id) ?? [];
      const peer = r.kind === 'DIRECT' ? convMembers.find((m) => m.user_id !== userId) : null;
      const last = lastMsgMap.get(r.id);
      const readMs = r.last_read_at ? new Date(r.last_read_at).getTime() : 0;
      const unreadCount = unreadRows.filter(
        (m) =>
          m.conversation_id === r.id &&
          m.sender_id !== userId &&
          new Date(m.created_at).getTime() > readMs,
      ).length;

      return {
        id: r.id,
        kind: r.kind,
        workroomType: r.workroom_type,
        channelVisibility: r.channel_visibility,
        title: r.title ?? peer?.display_name ?? 'Direct Message',
        description: r.description,
        priorityCategory: r.priority_category,
        memberRole: r.member_role,
        requestStatus: r.request_status,
        memberCount: convMembers.length,
        peerUserId: peer?.user_id ?? null,
        lastMessagePreview: last
          ? last.deleted_at
            ? 'Message deleted'
            : last.body.slice(0, 120)
          : null,
        lastMessageAt: r.last_message_at,
        unreadCount,
        isMuted: r.is_muted,
        isArchived: r.is_archived,
        isPinned: r.is_pinned,
        isStarred: r.is_starred,
        isImportant: r.is_important,
        isDemo: r.is_demo,
        context: r.context_module
          ? {
              module: r.context_module,
              type: r.context_type,
              id: r.context_id,
              title: r.context_title,
              status: r.context_status,
              url: r.context_url,
            }
          : null,
      };
    };

    const mapped = rows.map(mapRow);
    const requests = mapped.filter((c) => c.requestStatus === 'PENDING');
    let items = mapped.filter((c) => c.requestStatus === 'ACCEPTED');

    if (kind) items = items.filter((c) => c.kind === kind);
    if (filter === 'UNREAD') items = items.filter((c) => c.unreadCount > 0 && !c.isArchived);
    else if (filter === 'IMPORTANT') items = items.filter((c) => c.isImportant && !c.isArchived);
    else if (filter === 'STARRED') items = items.filter((c) => c.isStarred && !c.isArchived);
    else if (filter === 'PERSONAL')
      items = items.filter((c) => c.priorityCategory === 'PERSONAL' && !c.isArchived);
    else if (filter === 'PROFESSIONAL')
      items = items.filter((c) => c.priorityCategory === 'PROFESSIONAL' && !c.isArchived);
    else if (filter === 'WORKROOM') items = items.filter((c) => c.kind === 'WORKROOM');
    else if (filter === 'ARCHIVED') items = items.filter((c) => c.isArchived);
    else items = items.filter((c) => !c.isArchived);

    return { items, requests };
  }

  async createOrFindDirect(
    userId: string,
    peerUserId: string,
    context: {
      module?: 'U_LEARN' | 'U_CAREER' | 'U_FREELANCING' | 'U_CONNECT' | 'ORGANISATION';
      type?: string;
      id?: string;
      title?: string;
      status?: string;
      url?: string;
    } | null,
    traceId: string,
  ) {
    if (peerUserId === userId) {
      throw new AppError(409, 'CONFLICT', 'Cannot start a direct chat with yourself.');
    }
    const peer = await this.db
      .selectFrom('identity.users')
      .select(['id', 'status'])
      .where('id', '=', peerUserId)
      .executeTakeFirst();
    if (!peer || peer.status !== 'ACTIVE') throw AppError.notFound();
    if (await this.isBlockedEitherWay(userId, peerUserId)) {
      throw AppError.notAllowed();
    }

    // Reuse existing 1:1 thread if no distinct context specified
    if (!context?.id) {
      const existing = await this.db
        .selectFrom('chat.conversation as c')
        .innerJoin('chat.conversation_member as m1', 'm1.conversation_id', 'c.id')
        .innerJoin('chat.conversation_member as m2', 'm2.conversation_id', 'c.id')
        .select('c.id')
        .where('c.kind', '=', 'DIRECT')
        .where('m1.user_id', '=', userId)
        .where('m1.removed_at', 'is', null)
        .where('m2.user_id', '=', peerUserId)
        .where('m2.removed_at', 'is', null)
        .executeTakeFirst();
      if (existing) return { id: existing.id, reused: true };
    }

    const peerPrivacy = await this.db
      .selectFrom('chat.user_privacy_setting')
      .select('allow_message_requests')
      .where('user_id', '=', peerUserId)
      .executeTakeFirst();

    if (peerPrivacy?.allow_message_requests === false) {
      throw AppError.notAllowed();
    }

    const conv = await this.db
      .insertInto('chat.conversation')
      .values({
        kind: 'DIRECT',
        priority_category: context?.module ? 'PROFESSIONAL' : 'PERSONAL',
        context_module: context?.module ?? null,
        context_type: context?.type ?? null,
        context_id: context?.id ?? null,
        context_title: context?.title ?? null,
        context_status: context?.status ?? null,
        context_url: context?.url ?? null,
        created_by: userId,
      })
      .returning(['id'])
      .executeTakeFirstOrThrow();

    await this.db
      .insertInto('chat.conversation_member')
      .values([
        {
          conversation_id: conv.id,
          user_id: userId,
          member_role: 'MEMBER',
          request_status: 'ACCEPTED',
        },
        {
          conversation_id: conv.id,
          user_id: peerUserId,
          member_role: 'MEMBER',
          request_status: 'PENDING',
        },
      ])
      .execute();

    await recordAudit(this.db, {
      actorId: userId,
      action: 'CHAT_CONVERSATION_CREATED',
      detail: 'DIRECT',
      traceId,
    });
    return { id: conv.id, reused: false };
  }

  async respondRequest(conversationId: string, userId: string, decision: 'ACCEPTED' | 'DECLINED') {
    const member = await this.requireMembership(conversationId, userId, true);
    if (member.request_status !== 'PENDING') {
      throw new AppError(409, 'CONFLICT', 'This request has already been handled.');
    }
    await this.db
      .updateTable('chat.conversation_member')
      .set({
        request_status: decision,
        removed_at: decision === 'DECLINED' ? new Date() : null,
      })
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', userId)
      .execute();
    return { conversationId, status: decision };
  }

  async createGroupOrSpace(
    userId: string,
    input: {
      kind: 'GROUP' | 'WORKROOM' | 'CHANNEL';
      title: string;
      description?: string | null;
      workroomType?:
        'PROJECT' | 'FREELANCE' | 'LEARNING' | 'HIRING' | 'ORGANISATION' | 'PROFESSIONAL' | null;
      channelVisibility?: 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY' | null;
      memberIds?: string[];
      context?: {
        module?: 'U_LEARN' | 'U_CAREER' | 'U_FREELANCING' | 'U_CONNECT' | 'ORGANISATION';
        type?: string;
        id?: string;
        title?: string;
        status?: string;
        url?: string;
      } | null;
    },
    traceId: string,
  ) {
    const conv = await this.db
      .insertInto('chat.conversation')
      .values({
        kind: input.kind,
        title: input.title,
        description: input.description ?? null,
        workroom_type: input.kind === 'WORKROOM' ? (input.workroomType ?? 'PROJECT') : null,
        channel_visibility: input.kind === 'CHANNEL' ? (input.channelVisibility ?? 'PUBLIC') : null,
        priority_category:
          input.kind === 'WORKROOM'
            ? 'WORKROOM'
            : input.kind === 'CHANNEL'
              ? 'CHANNEL'
              : 'PROFESSIONAL',
        context_module: input.context?.module ?? null,
        context_type: input.context?.type ?? null,
        context_id: input.context?.id ?? null,
        context_title: input.context?.title ?? null,
        context_status: input.context?.status ?? null,
        context_url: input.context?.url ?? null,
        created_by: userId,
      })
      .returning(['id', 'title', 'kind'])
      .executeTakeFirstOrThrow();

    await this.db
      .insertInto('chat.conversation_member')
      .values({
        conversation_id: conv.id,
        user_id: userId,
        member_role: 'OWNER',
        request_status: 'ACCEPTED',
      })
      .execute();

    const uniquePeers = [...new Set(input.memberIds ?? [])].filter((id) => id !== userId);
    for (const peerId of uniquePeers) {
      await this.db
        .insertInto('chat.conversation_member')
        .values({
          conversation_id: conv.id,
          user_id: peerId,
          member_role: 'MEMBER',
          request_status: 'ACCEPTED',
        })
        .onConflict((oc) =>
          oc.columns(['conversation_id', 'user_id']).doUpdateSet({ removed_at: null }),
        )
        .execute();
    }

    if (input.kind === 'WORKROOM') {
      await this.db
        .insertInto('chat.workroom_activity')
        .values({
          conversation_id: conv.id,
          actor_id: userId,
          event_type: 'CREATED',
          summary: `Created workroom "${input.title}".`,
        })
        .execute();
    }

    await recordAudit(this.db, {
      actorId: userId,
      action: 'CHAT_CONVERSATION_CREATED',
      detail: input.kind,
      traceId,
    });
    return conv;
  }

  async getConversationDetail(conversationId: string, userId: string) {
    const mine = await this.requireMembership(conversationId, userId, true);
    const conv = await this.db
      .selectFrom('chat.conversation')
      .selectAll()
      .where('id', '=', conversationId)
      .executeTakeFirstOrThrow();

    const [members, pins, files, tasks, polls, actions] = await Promise.all([
      this.db
        .selectFrom('chat.conversation_member as m')
        .innerJoin('identity.user_profile as p', 'p.user_id', 'm.user_id')
        .select([
          'm.user_id',
          'm.member_role',
          'm.request_status',
          'm.can_post',
          'p.display_name',
          'p.headline',
        ])
        .where('m.conversation_id', '=', conversationId)
        .where('m.removed_at', 'is', null)
        .execute(),
      this.db
        .selectFrom('chat.message_pin as mp')
        .innerJoin('chat.message as msg', 'msg.id', 'mp.message_id')
        .select(['msg.id', 'msg.body', 'mp.pinned_at'])
        .where('mp.conversation_id', '=', conversationId)
        .orderBy('mp.pinned_at', 'desc')
        .execute(),
      this.db
        .selectFrom('chat.attachment')
        .select(['id', 'original_name', 'mime_type', 'size_bytes', 'created_at', 'uploader_id'])
        .where('conversation_id', '=', conversationId)
        .where('deleted_at', 'is', null)
        .orderBy('created_at', 'desc')
        .execute(),
      conv.kind === 'WORKROOM'
        ? this.db
            .selectFrom('chat.workroom_task')
            .selectAll()
            .where('conversation_id', '=', conversationId)
            .orderBy('created_at', 'desc')
            .execute()
        : Promise.resolve([]),
      conv.kind === 'CHANNEL'
        ? this.db
            .selectFrom('chat.channel_poll')
            .selectAll()
            .where('conversation_id', '=', conversationId)
            .orderBy('created_at', 'desc')
            .execute()
        : Promise.resolve([]),
      this.db
        .selectFrom('chat.action_message')
        .selectAll()
        .where('conversation_id', '=', conversationId)
        .orderBy('created_at', 'desc')
        .execute(),
    ]);

    const badges = await this.context.getVerifiedBadgesForUsers(members.map((m) => m.user_id));

    return {
      id: conv.id,
      kind: conv.kind,
      title: conv.title,
      description: conv.description,
      workroomType: conv.workroom_type,
      channelVisibility: conv.channel_visibility,
      priorityCategory: conv.priority_category,
      myRole: mine.member_role,
      myPrefs: {
        isMuted: mine.is_muted,
        isArchived: mine.is_archived,
        isPinned: mine.is_pinned,
        isStarred: mine.is_starred,
        isImportant: mine.is_important,
        requestStatus: mine.request_status,
      },
      context: conv.context_module
        ? {
            module: conv.context_module,
            type: conv.context_type,
            id: conv.context_id,
            title: conv.context_title,
            status: conv.context_status,
            url: conv.context_url,
          }
        : null,
      members: members.map((m) => ({
        userId: m.user_id,
        displayName: m.display_name,
        headline: m.headline,
        memberRole: m.member_role,
        requestStatus: m.request_status,
        canPost: m.can_post,
        badges: badges.get(m.user_id) ?? [],
      })),
      pins: pins.map((p) => ({ id: p.id, body: p.body, pinnedAt: p.pinned_at })),
      files: files.map((f) => ({
        id: f.id,
        originalName: f.original_name,
        mimeType: f.mime_type,
        sizeBytes: f.size_bytes,
        createdAt: f.created_at,
      })),
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        status: t.status,
        dueDate: t.due_date,
      })),
      polls: polls.map((p) => ({
        id: p.id,
        question: p.question,
        options: p.options,
        isClosed: p.is_closed,
      })),
      actions: actions.map((a) => ({
        id: a.id,
        actionType: a.action_type,
        title: a.title,
        details: a.details,
        dueAt: a.due_at,
        status: a.status,
      })),
    };
  }

  async updateConversationPrefs(
    conversationId: string,
    userId: string,
    patch: {
      isMuted?: boolean;
      isArchived?: boolean;
      isPinned?: boolean;
      isStarred?: boolean;
      isImportant?: boolean;
    },
  ) {
    await this.requireMembership(conversationId, userId);
    await this.db
      .updateTable('chat.conversation_member')
      .set({
        ...(patch.isMuted !== undefined ? { is_muted: patch.isMuted } : {}),
        ...(patch.isArchived !== undefined ? { is_archived: patch.isArchived } : {}),
        ...(patch.isPinned !== undefined ? { is_pinned: patch.isPinned } : {}),
        ...(patch.isStarred !== undefined ? { is_starred: patch.isStarred } : {}),
        ...(patch.isImportant !== undefined ? { is_important: patch.isImportant } : {}),
      })
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', userId)
      .execute();
    return { saved: true };
  }

  async addOrUpdateMember(
    conversationId: string,
    actorId: string,
    targetUserId: string,
    role: 'ADMIN' | 'MODERATOR' | 'MEMBER',
    traceId: string,
  ) {
    const actor = await this.requireMembership(conversationId, actorId);
    if (!['OWNER', 'ADMIN'].includes(actor.member_role)) throw AppError.notAllowed();

    await this.db
      .insertInto('chat.conversation_member')
      .values({
        conversation_id: conversationId,
        user_id: targetUserId,
        member_role: role,
        request_status: 'ACCEPTED',
        removed_at: null,
      })
      .onConflict((oc) =>
        oc.columns(['conversation_id', 'user_id']).doUpdateSet({
          member_role: role,
          request_status: 'ACCEPTED',
          removed_at: null,
        }),
      )
      .execute();

    await recordAudit(this.db, {
      actorId,
      action: 'CHAT_MEMBER_CHANGED',
      detail: `ADD_${role}`,
      traceId,
    });
    return { userId: targetUserId, memberRole: role };
  }

  async removeMember(
    conversationId: string,
    actorId: string,
    targetUserId: string,
    traceId: string,
  ) {
    const actor = await this.requireMembership(conversationId, actorId);
    const isSelf = actorId === targetUserId;
    if (!isSelf && !['OWNER', 'ADMIN'].includes(actor.member_role)) throw AppError.notAllowed();

    await this.db
      .updateTable('chat.conversation_member')
      .set({ removed_at: new Date() })
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', targetUserId)
      .execute();

    await recordAudit(this.db, {
      actorId,
      action: 'CHAT_MEMBER_CHANGED',
      detail: isSelf ? 'LEFT' : 'REMOVED',
      traceId,
    });
    return { removed: true };
  }

  async listMessages(conversationId: string, userId: string, limit = 50) {
    await this.requireMembership(conversationId, userId, true);
    const msgs = await this.db
      .selectFrom('chat.message as m')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'm.sender_id')
      .select([
        'm.id',
        'm.sender_id',
        'm.client_id',
        'm.message_type',
        'm.body',
        'm.reply_to_id',
        'm.forwarded_label',
        'm.edited_at',
        'm.deleted_at',
        'm.created_at',
        'p.display_name as sender_name',
      ])
      .where('m.conversation_id', '=', conversationId)
      .orderBy('m.created_at', 'desc')
      .limit(Math.min(limit, 100))
      .execute();

    const ordered = [...msgs].reverse();
    const msgIds = ordered.map((m) => m.id);
    const [reactions, pins, saved, attachments] =
      msgIds.length > 0
        ? await Promise.all([
            this.db
              .selectFrom('chat.message_reaction')
              .select(['message_id', 'user_id', 'emoji'])
              .where('message_id', 'in', msgIds)
              .execute(),
            this.db
              .selectFrom('chat.message_pin')
              .select('message_id')
              .where('conversation_id', '=', conversationId)
              .execute(),
            this.db
              .selectFrom('chat.saved_message')
              .select('message_id')
              .where('user_id', '=', userId)
              .where('message_id', 'in', msgIds)
              .execute(),
            this.db
              .selectFrom('chat.attachment')
              .select(['id', 'message_id', 'original_name', 'mime_type', 'size_bytes'])
              .where('message_id', 'in', msgIds)
              .where('deleted_at', 'is', null)
              .execute(),
          ])
        : [[], [], [], []];

    const pinSet = new Set(pins.map((p) => p.message_id));
    const savedSet = new Set(saved.map((s) => s.message_id));

    return {
      items: ordered.map((m) => {
        const rxMap = new Map<string, { emoji: string; count: number; mine: boolean }>();
        for (const r of reactions) {
          if (r.message_id !== m.id) continue;
          const prev = rxMap.get(r.emoji) ?? { emoji: r.emoji, count: 0, mine: false };
          prev.count += 1;
          if (r.user_id === userId) prev.mine = true;
          rxMap.set(r.emoji, prev);
        }
        return {
          id: m.id,
          senderId: m.sender_id,
          senderName: m.sender_name ?? 'System',
          clientId: m.client_id,
          messageType: m.message_type,
          body: m.deleted_at ? '' : m.body,
          deleted: Boolean(m.deleted_at),
          replyToId: m.reply_to_id,
          forwardedLabel: m.forwarded_label,
          editedAt: m.edited_at,
          createdAt: m.created_at,
          pinned: pinSet.has(m.id),
          saved: savedSet.has(m.id),
          reactions: [...rxMap.values()],
          attachments: attachments
            .filter((a) => a.message_id === m.id)
            .map((a) => ({
              id: a.id,
              originalName: a.original_name,
              mimeType: a.mime_type,
              sizeBytes: a.size_bytes,
            })),
        };
      }),
    };
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    input: {
      clientId: string;
      body: string;
      messageType?: 'TEXT' | 'FILE' | 'ACTION' | 'ANNOUNCEMENT' | 'POLL' | 'SYSTEM';
      replyToId?: string | null;
      forwardedFromId?: string | null;
    },
  ) {
    const member = await this.requireMembership(conversationId, senderId);
    if (!member.can_post) throw AppError.notAllowed();

    // Idempotency: if (conversation_id, client_id) already exists, return persisted message without duplicating
    const existing = await this.db
      .selectFrom('chat.message')
      .selectAll()
      .where('conversation_id', '=', conversationId)
      .where('client_id', '=', input.clientId)
      .executeTakeFirst();
    if (existing) {
      return { id: existing.id, createdAt: existing.created_at, duplicate: true };
    }

    let forwardedLabel: string | null = null;
    if (input.forwardedFromId) {
      const src = await this.db
        .selectFrom('chat.message as m')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'm.sender_id')
        .select(['m.conversation_id', 'p.display_name'])
        .where('m.id', '=', input.forwardedFromId)
        .executeTakeFirst();
      if (src) {
        await this.requireMembership(src.conversation_id, senderId);
        forwardedLabel = `Forwarded from ${src.display_name ?? 'Member'}`;
      }
    }

    const msg = await this.db
      .insertInto('chat.message')
      .values({
        conversation_id: conversationId,
        sender_id: senderId,
        client_id: input.clientId,
        message_type: input.messageType ?? 'TEXT',
        body: input.body,
        reply_to_id: input.replyToId ?? null,
        forwarded_from_id: input.forwardedFromId ?? null,
        forwarded_label: forwardedLabel,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.db
      .updateTable('chat.conversation')
      .set({ last_message_at: new Date(), updated_at: new Date() })
      .where('id', '=', conversationId)
      .execute();

    await this.db
      .updateTable('chat.conversation_member')
      .set({ last_read_message_id: msg.id, last_read_at: new Date() })
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', senderId)
      .execute();

    const recipientIds = await this.getActiveMemberIds(conversationId);
    this.events.emitToUsers(recipientIds, {
      type: 'message.created',
      payload: { conversationId, messageId: msg.id, senderId, body: msg.body },
    });

    // In-app notifications for other unmuted members (reuses shared platform.notification)
    const others = await this.db
      .selectFrom('chat.conversation_member')
      .select(['user_id', 'is_muted'])
      .where('conversation_id', '=', conversationId)
      .where('user_id', '<>', senderId)
      .where('removed_at', 'is', null)
      .where('request_status', '=', 'ACCEPTED')
      .execute();

    for (const o of others) {
      if (o.is_muted) continue;
      await this.db
        .insertInto('platform.notification')
        .values({
          user_id: o.user_id,
          module: 'CHAT',
          category: 'MESSAGE',
          title: 'New U CHAT message',
          body: input.body.slice(0, 120),
          link_path: `/chat?c=${conversationId}`,
        })
        .execute();
    }

    return { id: msg.id, createdAt: msg.created_at, duplicate: false };
  }

  async editMessage(messageId: string, userId: string, body: string) {
    const msg = await this.db
      .selectFrom('chat.message')
      .selectAll()
      .where('id', '=', messageId)
      .executeTakeFirst();
    if (!msg || msg.deleted_at) throw AppError.notFound();
    if (msg.sender_id !== userId) throw AppError.notAllowed();

    await this.db
      .updateTable('chat.message')
      .set({ body, edited_at: new Date() })
      .where('id', '=', messageId)
      .execute();

    const memberIds = await this.getActiveMemberIds(msg.conversation_id);
    this.events.emitToUsers(memberIds, {
      type: 'message.updated',
      payload: { conversationId: msg.conversation_id, messageId, body },
    });
    return { id: messageId, body };
  }

  async deleteMessage(messageId: string, userId: string) {
    const msg = await this.db
      .selectFrom('chat.message')
      .selectAll()
      .where('id', '=', messageId)
      .executeTakeFirst();
    if (!msg) throw AppError.notFound();
    const member = await this.requireMembership(msg.conversation_id, userId);
    if (msg.sender_id !== userId && !['OWNER', 'ADMIN', 'MODERATOR'].includes(member.member_role)) {
      throw AppError.notAllowed();
    }

    await this.db
      .updateTable('chat.message')
      .set({ deleted_at: new Date(), body: '' })
      .where('id', '=', messageId)
      .execute();

    const memberIds = await this.getActiveMemberIds(msg.conversation_id);
    this.events.emitToUsers(memberIds, {
      type: 'message.deleted',
      payload: { conversationId: msg.conversation_id, messageId },
    });
    return { deleted: true };
  }

  async toggleReaction(messageId: string, userId: string, emoji: string) {
    const msg = await this.db
      .selectFrom('chat.message')
      .select(['id', 'conversation_id'])
      .where('id', '=', messageId)
      .executeTakeFirst();
    if (!msg) throw AppError.notFound();
    await this.requireMembership(msg.conversation_id, userId);

    const existing = await this.db
      .selectFrom('chat.message_reaction')
      .select('message_id')
      .where('message_id', '=', messageId)
      .where('user_id', '=', userId)
      .where('emoji', '=', emoji)
      .executeTakeFirst();

    if (existing) {
      await this.db
        .deleteFrom('chat.message_reaction')
        .where('message_id', '=', messageId)
        .where('user_id', '=', userId)
        .where('emoji', '=', emoji)
        .execute();
    } else {
      await this.db
        .insertInto('chat.message_reaction')
        .values({ message_id: messageId, user_id: userId, emoji })
        .execute();
    }

    const memberIds = await this.getActiveMemberIds(msg.conversation_id);
    this.events.emitToUsers(memberIds, {
      type: 'message.reaction',
      payload: { conversationId: msg.conversation_id, messageId, emoji },
    });
    return { reacted: !existing };
  }

  async togglePin(messageId: string, userId: string) {
    const msg = await this.db
      .selectFrom('chat.message')
      .select(['id', 'conversation_id'])
      .where('id', '=', messageId)
      .executeTakeFirst();
    if (!msg) throw AppError.notFound();
    await this.requireMembership(msg.conversation_id, userId);

    const existing = await this.db
      .selectFrom('chat.message_pin')
      .select('message_id')
      .where('conversation_id', '=', msg.conversation_id)
      .where('message_id', '=', messageId)
      .executeTakeFirst();

    if (existing) {
      await this.db
        .deleteFrom('chat.message_pin')
        .where('conversation_id', '=', msg.conversation_id)
        .where('message_id', '=', messageId)
        .execute();
      return { pinned: false };
    }
    await this.db
      .insertInto('chat.message_pin')
      .values({ conversation_id: msg.conversation_id, message_id: messageId, pinned_by: userId })
      .execute();
    return { pinned: true };
  }

  async toggleSave(messageId: string, userId: string) {
    const msg = await this.db
      .selectFrom('chat.message')
      .select(['id', 'conversation_id'])
      .where('id', '=', messageId)
      .executeTakeFirst();
    if (!msg) throw AppError.notFound();
    await this.requireMembership(msg.conversation_id, userId);

    const existing = await this.db
      .selectFrom('chat.saved_message')
      .select('message_id')
      .where('user_id', '=', userId)
      .where('message_id', '=', messageId)
      .executeTakeFirst();

    if (existing) {
      await this.db
        .deleteFrom('chat.saved_message')
        .where('user_id', '=', userId)
        .where('message_id', '=', messageId)
        .execute();
      return { saved: false };
    }
    await this.db
      .insertInto('chat.saved_message')
      .values({ user_id: userId, message_id: messageId })
      .execute();
    return { saved: true };
  }

  async listSavedMessages(userId: string) {
    const rows = await this.db
      .selectFrom('chat.saved_message as s')
      .innerJoin('chat.message as m', 'm.id', 's.message_id')
      .innerJoin('chat.conversation as c', 'c.id', 'm.conversation_id')
      .innerJoin('chat.conversation_member as cm', (j) =>
        j.onRef('cm.conversation_id', '=', 'c.id').on('cm.user_id', '=', userId),
      )
      .leftJoin('identity.user_profile as p', 'p.user_id', 'm.sender_id')
      .select([
        'm.id as message_id',
        'm.conversation_id',
        'm.body',
        'm.created_at',
        'c.title as conversation_title',
        'p.display_name as sender_name',
        's.saved_at',
      ])
      .where('s.user_id', '=', userId)
      .where('cm.removed_at', 'is', null)
      .orderBy('s.saved_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        messageId: r.message_id,
        conversationId: r.conversation_id,
        conversationTitle: r.conversation_title ?? 'Direct Message',
        senderName: r.sender_name ?? 'Member',
        body: r.body,
        savedAt: r.saved_at,
      })),
    };
  }

  async markRead(conversationId: string, userId: string, messageId?: string) {
    await this.requireMembership(conversationId, userId);
    await this.db
      .updateTable('chat.conversation_member')
      .set({
        last_read_at: new Date(),
        ...(messageId ? { last_read_message_id: messageId } : {}),
      })
      .where('conversation_id', '=', conversationId)
      .where('user_id', '=', userId)
      .execute();

    const privacy = await this.db
      .selectFrom('chat.user_privacy_setting')
      .select('send_read_receipts')
      .where('user_id', '=', userId)
      .executeTakeFirst();

    if (privacy?.send_read_receipts !== false) {
      const memberIds = await this.getActiveMemberIds(conversationId);
      this.events.emitToUsers(memberIds, {
        type: 'read',
        payload: { conversationId, userId, at: new Date().toISOString() },
      });
    }
    return { ok: true };
  }

  async emitTyping(conversationId: string, userId: string) {
    await this.requireMembership(conversationId, userId);
    const privacy = await this.db
      .selectFrom('chat.user_privacy_setting')
      .select('send_typing_indicators')
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (privacy?.send_typing_indicators === false) return { sent: false };

    const memberIds = (await this.getActiveMemberIds(conversationId)).filter((id) => id !== userId);
    this.events.emitToUsers(memberIds, {
      type: 'typing',
      payload: { conversationId, userId, at: new Date().toISOString() },
    });
    return { sent: true };
  }
}
