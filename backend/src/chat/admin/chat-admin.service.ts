import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';

/**
 * Policy-compliant moderation & aggregate admin metrics.
 * Administrators never browse private conversations arbitrarily — only reported
 * excerpts and aggregate operational counts are shown.
 */
@Injectable()
export class ChatAdminService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async submitReport(
    reporterId: string,
    input: {
      targetType: 'MESSAGE' | 'USER' | 'GROUP' | 'CHANNEL' | 'WORKROOM';
      targetId: string;
      reason: string;
      reportedExcerpt?: string | null;
    },
    traceId: string,
  ) {
    const row = await this.db
      .insertInto('chat.report')
      .values({
        reporter_id: reporterId,
        target_type: input.targetType,
        target_id: input.targetId,
        reason: input.reason,
        reported_excerpt: input.reportedExcerpt ?? null,
        status: 'OPEN',
      })
      .returning(['id', 'status'])
      .executeTakeFirstOrThrow();

    await recordAudit(this.db, {
      actorId: reporterId,
      action: 'CHAT_REPORT_SUBMITTED',
      detail: input.targetType,
      traceId,
    });
    return row;
  }

  async getOverview() {
    const [convs, msgs, reports, calls, meetings, files] = await Promise.all([
      this.db
        .selectFrom('chat.conversation')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.message')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.report')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .where('status', '=', 'OPEN')
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.call_session')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.meeting')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .executeTakeFirst(),
      this.db
        .selectFrom('chat.attachment')
        .select((eb) => eb.fn.countAll<string>().as('cnt'))
        .where('deleted_at', 'is', null)
        .executeTakeFirst(),
    ]);

    return {
      totalConversations: Number(convs?.cnt ?? 0),
      totalMessages: Number(msgs?.cnt ?? 0),
      openReports: Number(reports?.cnt ?? 0),
      totalCalls: Number(calls?.cnt ?? 0),
      totalMeetings: Number(meetings?.cnt ?? 0),
      activeFiles: Number(files?.cnt ?? 0),
      privacyPolicyNote:
        'Only aggregate counts and user-submitted report excerpts are exposed here. Private message contents are not surfaced in admin analytics.',
    };
  }

  async listReports() {
    const rows = await this.db
      .selectFrom('chat.report as r')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'r.reporter_id')
      .select([
        'r.id',
        'r.target_type',
        'r.target_id',
        'r.reason',
        'r.reported_excerpt',
        'r.status',
        'r.resolution_notes',
        'r.created_at',
        'p.display_name as reporter_name',
      ])
      .orderBy('r.created_at', 'desc')
      .limit(100)
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reason: r.reason,
        reportedExcerpt: r.reported_excerpt,
        status: r.status,
        resolutionNotes: r.resolution_notes,
        reporterName: r.reporter_name ?? 'Member',
        createdAt: r.created_at,
      })),
    };
  }

  async moderateReport(
    moderatorId: string,
    reportId: string,
    action:
      | 'DISMISSED'
      | 'MESSAGE_HIDDEN'
      | 'MEMBER_RESTRICTED'
      | 'CONVERSATION_ARCHIVED'
      | 'WARNING_ISSUED',
    notes: string,
    traceId: string,
  ) {
    const report = await this.db
      .selectFrom('chat.report')
      .selectAll()
      .where('id', '=', reportId)
      .executeTakeFirst();
    if (!report) throw AppError.notFound();

    if (action === 'MESSAGE_HIDDEN' && report.target_type === 'MESSAGE') {
      await this.db
        .updateTable('chat.message')
        .set({ deleted_at: new Date(), body: '' })
        .where('id', '=', report.target_id)
        .execute();
    }
    if (
      action === 'CONVERSATION_ARCHIVED' &&
      ['GROUP', 'CHANNEL', 'WORKROOM'].includes(report.target_type)
    ) {
      await this.db
        .updateTable('chat.conversation')
        .set({ is_archived: true, updated_at: new Date() })
        .where('id', '=', report.target_id)
        .execute();
    }

    const nextStatus = action === 'DISMISSED' ? 'DISMISSED' : 'ACTION_TAKEN';
    await this.db
      .updateTable('chat.report')
      .set({
        status: nextStatus,
        assigned_moderator_id: moderatorId,
        resolution_notes: notes,
        resolved_at: new Date(),
      })
      .where('id', '=', reportId)
      .execute();

    await this.db
      .insertInto('chat.moderation_action')
      .values({ report_id: reportId, moderator_id: moderatorId, action, notes })
      .execute();

    await recordAudit(this.db, {
      actorId: moderatorId,
      action: 'CHAT_MODERATED',
      detail: action,
      traceId,
    });
    return { reportId, status: nextStatus, action };
  }

  async listAuditLogs() {
    const rows = await this.db
      .selectFrom('platform.audit_event as e')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'e.actor_id')
      .select(['e.id', 'e.occurred_at', 'e.action', 'e.detail', 'p.display_name as actor_name'])
      .where('e.action', 'like', 'CHAT_%')
      .orderBy('e.occurred_at', 'desc')
      .limit(100)
      .execute();

    return {
      items: rows.map((r) => ({
        id: String(r.id),
        occurredAt: r.occurred_at,
        action: r.action,
        detail: r.detail,
        actorName: r.actor_name,
      })),
    };
  }
}
