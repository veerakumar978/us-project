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
  | 'PLAN_CHECKOUT_SIMULATED'
  | 'ACCESS_REFUSED'
  | 'CONNECT_POST_CREATED'
  | 'CONNECT_POST_DELETED'
  | 'CONNECT_CIRCLE_POST_MODERATED'
  | 'CONNECT_REQUEST_SENT'
  | 'CONNECT_REQUEST_ACCEPTED'
  | 'CONNECT_REQUEST_DECLINED'
  | 'CONNECT_REQUEST_CANCELLED'
  | 'CONNECT_USER_BLOCKED'
  | 'CONNECT_REPORT_CREATED'
  | 'CONNECT_COLLAB_ACCEPTED'
  | 'CONNECT_COLLAB_DECLINED'
  | 'CONNECT_COLLAB_WITHDRAWN'
  | 'FREELANCE_PROJECT_CREATED'
  | 'FREELANCE_PROPOSAL_DECIDED'
  | 'FREELANCE_HIRE_DECIDED'
  | 'FREELANCE_QUOTE_ACCEPTED'
  | 'FREELANCE_ENGAGEMENT_STAGE'
  | 'FREELANCE_REVIEW_CREATED'
  | 'FREELANCE_REPORT_CREATED'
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
  | 'ADMIN_REPORT_RESOLVED'
  | 'LEARN_COURSE_CREATED'
  | 'LEARN_COURSE_UPDATED'
  | 'LEARN_COURSE_SUBMITTED'
  | 'LEARN_COURSE_REVIEWED'
  | 'LEARN_ENROLLED'
  | 'LEARN_LESSON_COMPLETED'
  | 'LEARN_COURSE_COMPLETED'
  | 'LEARN_INSTRUCTOR_VERIFIED'
  | 'LEARN_CATEGORY_CHANGED'
  | 'LEARN_PATH_CHANGED'
  | 'LEARN_PROJECT_SUBMITTED'
  | 'LEARN_PROJECT_REVIEWED'
  | 'LEARN_ASSESSMENT_GRADED'
  | 'LEARN_CERTIFICATE_ISSUED'
  | 'LEARN_CERTIFICATE_REVOKED'
  | 'LEARN_MENTOR_VERIFIED'
  | 'LEARN_BOOKING_CHANGED'
  | 'LEARN_ORG_CHANGED'
  | 'LEARN_COMMUNITY_MODERATED'
  | 'CHAT_CONVERSATION_CREATED'
  | 'CHAT_MEMBER_CHANGED'
  | 'CHAT_FILE_UPLOADED'
  | 'CHAT_FILE_DELETED'
  | 'CHAT_REPORT_SUBMITTED'
  | 'CHAT_MODERATED'
  | 'CHAT_MEETING_CHANGED';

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
