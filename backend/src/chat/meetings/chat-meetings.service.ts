import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { ChatMessagingService } from '../messaging/chat-messaging.service.js';
import { ChatEventsService } from '../realtime/chat-events.service.js';

@Injectable()
export class ChatMeetingsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(ChatEventsService) private readonly events: ChatEventsService,
    @Inject(ChatMessagingService) private readonly messaging: ChatMessagingService,
  ) {}

  // --- Meetings ---
  async listMeetings(userId: string) {
    const rows = await this.db
      .selectFrom('chat.meeting as m')
      .leftJoin('chat.meeting_participant as mp', (j) =>
        j.onRef('mp.meeting_id', '=', 'm.id').on('mp.user_id', '=', userId),
      )
      .leftJoin('identity.user_profile as hp', 'hp.user_id', 'm.host_id')
      .select([
        'm.id',
        'm.conversation_id',
        'm.host_id',
        'm.title',
        'm.description',
        'm.starts_at',
        'm.ends_at',
        'm.timezone',
        'm.meeting_url',
        'm.status',
        'm.is_demo',
        'mp.rsvp_status',
        'hp.display_name as host_name',
      ])
      .where((eb) => eb.or([eb('m.host_id', '=', userId), eb('mp.user_id', '=', userId)]))
      .orderBy('m.starts_at', 'asc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        conversationId: r.conversation_id,
        hostId: r.host_id,
        hostName: r.host_name ?? 'Host',
        title: r.title,
        description: r.description,
        startsAt: r.starts_at,
        endsAt: r.ends_at,
        timezone: r.timezone,
        meetingUrl: r.meeting_url,
        status: r.status,
        myRsvp: r.host_id === userId ? 'HOST' : (r.rsvp_status ?? 'INVITED'),
        isDemo: r.is_demo,
      })),
    };
  }

  async createMeeting(
    hostId: string,
    input: {
      conversationId?: string | null;
      title: string;
      description?: string | null;
      startsAt: string;
      endsAt: string;
      timezone?: string;
      meetingUrl?: string | null;
      participantIds?: string[];
    },
    traceId: string,
  ) {
    const start = new Date(input.startsAt);
    const end = new Date(input.endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new AppError(409, 'CONFLICT', 'Meeting end time must be after start time.');
    }
    if (input.conversationId) {
      await this.messaging.requireMembership(input.conversationId, hostId);
    }

    const meeting = await this.db
      .insertInto('chat.meeting')
      .values({
        conversation_id: input.conversationId ?? null,
        host_id: hostId,
        title: input.title,
        description: input.description ?? null,
        starts_at: start,
        ends_at: end,
        timezone: input.timezone ?? 'UTC',
        meeting_url: input.meetingUrl ?? null,
        status: 'SCHEDULED',
      })
      .returning(['id', 'title', 'starts_at', 'ends_at'])
      .executeTakeFirstOrThrow();

    const invitees = [...new Set(input.participantIds ?? [])].filter((id) => id !== hostId);
    for (const pid of invitees) {
      await this.db
        .insertInto('chat.meeting_participant')
        .values({ meeting_id: meeting.id, user_id: pid, rsvp_status: 'INVITED' })
        .onConflict((oc) => oc.columns(['meeting_id', 'user_id']).doNothing())
        .execute();
    }

    this.events.emitToUsers(invitees, {
      type: 'meeting.updated',
      payload: { meetingId: meeting.id, title: meeting.title },
    });

    await recordAudit(this.db, {
      actorId: hostId,
      action: 'CHAT_MEETING_CHANGED',
      detail: 'CREATED',
      traceId,
    });
    return meeting;
  }

  async rsvpMeeting(meetingId: string, userId: string, status: 'ACCEPTED' | 'DECLINED') {
    await this.db
      .updateTable('chat.meeting_participant')
      .set({ rsvp_status: status, responded_at: new Date() })
      .where('meeting_id', '=', meetingId)
      .where('user_id', '=', userId)
      .execute();
    return { meetingId, rsvp: status };
  }

  async cancelMeeting(meetingId: string, hostId: string, traceId: string) {
    const meeting = await this.db
      .selectFrom('chat.meeting')
      .select(['id', 'host_id'])
      .where('id', '=', meetingId)
      .executeTakeFirst();
    if (!meeting) throw AppError.notFound();
    if (meeting.host_id !== hostId) throw AppError.notAllowed();

    await this.db
      .updateTable('chat.meeting')
      .set({ status: 'CANCELLED', updated_at: new Date() })
      .where('id', '=', meetingId)
      .execute();
    await recordAudit(this.db, {
      actorId: hostId,
      action: 'CHAT_MEETING_CHANGED',
      detail: 'CANCELLED',
      traceId,
    });
    return { id: meetingId, status: 'CANCELLED' };
  }

  // --- Call Signaling Sessions (honest signaling-only; TURN/SFU not configured) ---
  async startCall(conversationId: string, userId: string, callType: 'AUDIO' | 'VIDEO') {
    await this.messaging.requireMembership(conversationId, userId);
    const call = await this.db
      .insertInto('chat.call_session')
      .values({
        conversation_id: conversationId,
        initiator_id: userId,
        call_type: callType,
        status: 'RINGING',
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    const memberIds = await this.messaging.getActiveMemberIds(conversationId);
    for (const mid of memberIds) {
      await this.db
        .insertInto('chat.call_participant')
        .values({
          call_id: call.id,
          user_id: mid,
          state: mid === userId ? 'JOINED' : 'INVITED',
        })
        .execute();
    }

    this.events.emitToUsers(
      memberIds.filter((id) => id !== userId),
      {
        type: 'call.invite',
        payload: { callId: call.id, conversationId, initiatorId: userId, callType },
      },
    );

    return {
      id: call.id,
      status: call.status,
      callType: call.call_type,
      mediaNotice:
        'Signaling is live via SSE. External WebRTC TURN/SFU server is not configured in this environment, so live WAN audio/video streams require media relay setup.',
    };
  }

  async updateCallState(callId: string, userId: string, action: 'ACCEPT' | 'DECLINE' | 'END') {
    const call = await this.db
      .selectFrom('chat.call_session')
      .selectAll()
      .where('id', '=', callId)
      .executeTakeFirst();
    if (!call) throw AppError.notFound();
    await this.messaging.requireMembership(call.conversation_id, userId);

    const nextStatus = action === 'ACCEPT' ? 'ACTIVE' : action === 'DECLINE' ? 'DECLINED' : 'ENDED';
    await this.db
      .updateTable('chat.call_session')
      .set({
        status: nextStatus,
        ended_at: action === 'END' || action === 'DECLINE' ? new Date() : null,
      })
      .where('id', '=', callId)
      .execute();

    const memberIds = await this.messaging.getActiveMemberIds(call.conversation_id);
    this.events.emitToUsers(memberIds, {
      type: 'call.updated',
      payload: { callId, status: nextStatus, byUserId: userId },
    });
    return { callId, status: nextStatus };
  }

  async listCallHistory(userId: string) {
    const rows = await this.db
      .selectFrom('chat.call_session as cs')
      .innerJoin('chat.conversation_member as cm', (j) =>
        j.onRef('cm.conversation_id', '=', 'cs.conversation_id').on('cm.user_id', '=', userId),
      )
      .innerJoin('chat.conversation as c', 'c.id', 'cs.conversation_id')
      .select([
        'cs.id',
        'cs.conversation_id',
        'cs.call_type',
        'cs.status',
        'cs.started_at',
        'cs.ended_at',
        'c.title',
      ])
      .where('cm.removed_at', 'is', null)
      .orderBy('cs.started_at', 'desc')
      .limit(20)
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        conversationId: r.conversation_id,
        conversationTitle: r.title ?? 'Direct Message',
        callType: r.call_type,
        status: r.status,
        startedAt: r.started_at,
        endedAt: r.ended_at,
      })),
    };
  }

  // --- Privacy, Notification Preferences, Presence & Blocks ---
  async getSettings(userId: string) {
    const [privacy, notif, blocks] = await Promise.all([
      this.db
        .selectFrom('chat.user_privacy_setting')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.user_notification_setting')
        .selectAll()
        .where('user_id', '=', userId)
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.user_block as b')
        .innerJoin('identity.user_profile as p', 'p.user_id', 'b.blocked_id')
        .select(['b.blocked_id', 'b.created_at', 'p.display_name'])
        .where('b.blocker_id', '=', userId)
        .execute(),
    ]);

    return {
      privacy: {
        showOnline: privacy?.show_online ?? true,
        showLastSeen: privacy?.show_last_seen ?? true,
        sendReadReceipts: privacy?.send_read_receipts ?? true,
        sendTypingIndicators: privacy?.send_typing_indicators ?? true,
        allowMessageRequests: privacy?.allow_message_requests ?? true,
        allowGroupInvites: privacy?.allow_group_invites ?? true,
      },
      notifications: {
        directMessages: notif?.direct_messages ?? true,
        mentions: notif?.mentions ?? true,
        groupInvites: notif?.group_invites ?? true,
        workroomUpdates: notif?.workroom_updates ?? true,
        channelPosts: notif?.channel_posts ?? false,
        actionRequests: notif?.action_requests ?? true,
        meetingReminders: notif?.meeting_reminders ?? true,
      },
      blockedUsers: blocks.map((b) => ({
        userId: b.blocked_id,
        displayName: b.display_name,
        blockedAt: b.created_at,
      })),
    };
  }

  async updatePrivacy(
    userId: string,
    input: {
      showOnline: boolean;
      showLastSeen: boolean;
      sendReadReceipts: boolean;
      sendTypingIndicators: boolean;
      allowMessageRequests: boolean;
      allowGroupInvites: boolean;
    },
  ) {
    await this.db
      .insertInto('chat.user_privacy_setting')
      .values({
        user_id: userId,
        show_online: input.showOnline,
        show_last_seen: input.showLastSeen,
        send_read_receipts: input.sendReadReceipts,
        send_typing_indicators: input.sendTypingIndicators,
        allow_message_requests: input.allowMessageRequests,
        allow_group_invites: input.allowGroupInvites,
        updated_at: new Date(),
      })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          show_online: input.showOnline,
          show_last_seen: input.showLastSeen,
          send_read_receipts: input.sendReadReceipts,
          send_typing_indicators: input.sendTypingIndicators,
          allow_message_requests: input.allowMessageRequests,
          allow_group_invites: input.allowGroupInvites,
          updated_at: new Date(),
        }),
      )
      .execute();
    return { saved: true };
  }

  async updateNotifications(
    userId: string,
    input: {
      directMessages: boolean;
      mentions: boolean;
      groupInvites: boolean;
      workroomUpdates: boolean;
      channelPosts: boolean;
      actionRequests: boolean;
      meetingReminders: boolean;
    },
  ) {
    await this.db
      .insertInto('chat.user_notification_setting')
      .values({
        user_id: userId,
        direct_messages: input.directMessages,
        mentions: input.mentions,
        group_invites: input.groupInvites,
        workroom_updates: input.workroomUpdates,
        channel_posts: input.channelPosts,
        action_requests: input.actionRequests,
        meeting_reminders: input.meetingReminders,
        updated_at: new Date(),
      })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          direct_messages: input.directMessages,
          mentions: input.mentions,
          group_invites: input.groupInvites,
          workroom_updates: input.workroomUpdates,
          channel_posts: input.channelPosts,
          action_requests: input.actionRequests,
          meeting_reminders: input.meetingReminders,
          updated_at: new Date(),
        }),
      )
      .execute();
    return { saved: true };
  }

  async heartbeatPresence(userId: string, status: 'ONLINE' | 'AWAY' | 'OFFLINE') {
    await this.db
      .insertInto('chat.user_presence')
      .values({ user_id: userId, status, last_seen_at: new Date(), updated_at: new Date() })
      .onConflict((oc) =>
        oc.column('user_id').doUpdateSet({
          status,
          last_seen_at: new Date(),
          updated_at: new Date(),
        }),
      )
      .execute();
    return { status };
  }

  async blockUser(blockerId: string, blockedId: string, reason?: string | null) {
    if (blockerId === blockedId) throw new AppError(409, 'CONFLICT', 'Cannot block yourself.');
    await this.db
      .insertInto('chat.user_block')
      .values({ blocker_id: blockerId, blocked_id: blockedId, reason: reason ?? null })
      .onConflict((oc) => oc.columns(['blocker_id', 'blocked_id']).doNothing())
      .execute();
    return { blocked: true };
  }

  async unblockUser(blockerId: string, blockedId: string) {
    await this.db
      .deleteFrom('chat.user_block')
      .where('blocker_id', '=', blockerId)
      .where('blocked_id', '=', blockedId)
      .execute();
    return { blocked: false };
  }
}
