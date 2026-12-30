import type { Database } from '../database/database.js';

export type AuditAction =
  | 'ACCOUNT_REGISTERED'
  | 'ACCOUNT_VERIFIED'
  | 'VERIFICATION_CODE_ISSUED'
  | 'VERIFICATION_FAILED'
  | 'SIGNED_IN'
  | 'SIGN_IN_FAILED'
  | 'SIGN_IN_REFUSED'
  | 'SIGNED_OUT'
  | 'PROFILE_CHANGED'
  | 'ROLE_ADDED'
  | 'ROLE_REVOKED'
  | 'WORKSPACE_CHANGED'
  | 'ACCESS_REFUSED'
  | 'EMPLOYER_CREATED'
  | 'EMPLOYER_UPDATED'
  | 'EMPLOYER_MEMBER_CHANGED'
  | 'JOB_CREATED'
  | 'JOB_UPDATED'
  | 'JOB_STATUS_CHANGED'
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_STAGE_CHANGED'
  | 'APPLICATION_WITHDRAWN'
  | 'DISCOVERABILITY_CHANGED'
  | 'INVITATION_SENT'
  | 'INVITATION_RESPONDED'
  | 'EVIDENCE_REVIEW_SUBMITTED'
  | 'ADMIN_VERIFICATION_REVIEWED'
  | 'ADMIN_JOB_MODERATED'
  | 'ADMIN_REPORT_RESOLVED';

export interface AuditEvent {
  action: AuditAction;
  /** Null when the person is unknown, for example a sign-in with an unused email. */
  actorId: string | null;
  /** A short fixed word such as a role code. Never text typed by a user. */
  detail?: string;
  traceId: string;
}

/** Pass the transaction of the change itself, so that neither is stored without the other. */
export async function recordAudit(database: Database, event: AuditEvent): Promise<void> {
  await database
    .insertInto('platform.audit_event')
    .values({
      actor_id: event.actorId,
      action: event.action,
      detail: event.detail ?? null,
      trace_id: event.traceId,
    })
    .execute();
}
