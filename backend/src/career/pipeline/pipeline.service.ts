import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import {
  assertEmployerMember,
  assertEmployerOwnsApplication,
  PIPELINE_ROLES,
} from '../access/org-access.js';
import { MatchingService } from '../matching/matching.service.js';
import { createNotification } from '../notifications/notifications.service.js';

export type ApplicationStage =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'ASSESSMENT'
  | 'INTERVIEW'
  | 'SELECTED'
  | 'REJECTED';

@Injectable()
export class PipelineService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(MatchingService) private readonly matching: MatchingService,
  ) {}

  async listApplications(
    employerId: string,
    userId: string,
    filters: { jobId?: string; status?: string; q?: string },
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    let query = this.database
      .selectFrom('career.job_application as a')
      .innerJoin('career.job as j', 'j.id', 'a.job_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'a.candidate_id')
      .select([
        'a.id',
        'a.reference_code',
        'a.status',
        'a.submitted_at',
        'a.updated_at',
        'a.match_evaluation_id',
        'a.candidate_id',
        'j.id as job_id',
        'j.title as job_title',
        'p.display_name as candidate_name',
        'p.headline as candidate_headline',
        'p.city as candidate_city',
        'p.state as candidate_state',
      ])
      .where('j.employer_id', '=', employerId)
      .orderBy('a.submitted_at', 'desc');
    if (filters.jobId) {
      query = query.where('a.job_id', '=', filters.jobId);
    }
    if (filters.status) {
      query = query.where('a.status', '=', filters.status as never);
    }
    if (filters.q?.trim()) {
      const needle = `%${filters.q.trim().toLowerCase()}%`;
      query = query.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['p.display_name']), 'like', needle),
          eb(eb.fn('lower', ['j.title']), 'like', needle),
          eb(eb.fn('lower', ['a.reference_code']), 'like', needle),
        ]),
      );
    }
    const rows = await query.execute();
    const evalIds = rows
      .map((r) => r.match_evaluation_id)
      .filter((id): id is string => Boolean(id));
    const evals =
      evalIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.match_evaluation')
            .select(['id', 'summary_counts'])
            .where('id', 'in', evalIds)
            .execute();
    const evalMap = new Map(evals.map((e) => [e.id, e.summary_counts]));

    return {
      items: rows.map((r) => ({
        id: r.id,
        referenceCode: r.reference_code,
        status: r.status,
        submittedAt: r.submitted_at,
        updatedAt: r.updated_at,
        job: { id: r.job_id, title: r.job_title },
        candidate: {
          id: r.candidate_id,
          displayName: r.candidate_name,
          headline: r.candidate_headline,
          city: r.candidate_city,
          state: r.candidate_state,
        },
        matchSummary: r.match_evaluation_id ? (evalMap.get(r.match_evaluation_id) ?? null) : null,
      })),
    };
  }

  async getApplicationDetail(employerId: string, userId: string, applicationId: string) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const app = await assertEmployerOwnsApplication(this.database, employerId, applicationId);

    const [evidence, history, notes, interviews, assessments, matchEvaluation] = await Promise.all([
      this.database
        .selectFrom('career.application_evidence')
        .select(['id', 'evidence_snapshot'])
        .where('application_id', '=', applicationId)
        .execute(),
      this.database
        .selectFrom('career.application_status_history as h')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'h.actor_id')
        .select([
          'h.id',
          'h.previous_status',
          'h.new_status',
          'h.actor_scope',
          'h.reason',
          'h.occurred_at',
          'p.display_name as actor_name',
        ])
        .where('h.application_id', '=', applicationId)
        .orderBy('h.occurred_at', 'desc')
        .execute(),
      // STRICT SECURITY: employers ONLY see EMPLOYER_INTERNAL notes (never CANDIDATE_PRIVATE).
      this.database
        .selectFrom('career.application_note as n')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'n.author_id')
        .select(['n.id', 'n.body', 'n.created_at', 'p.display_name as author_name'])
        .where('n.application_id', '=', applicationId)
        .where('n.scope', '=', 'EMPLOYER_INTERNAL')
        .orderBy('n.created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('career.interview')
        .selectAll()
        .where('application_id', '=', applicationId)
        .orderBy('starts_at', 'desc')
        .execute(),
      this.database
        .selectFrom('career.assessment_assignment as aa')
        .innerJoin('career.assessment as a', 'a.id', 'aa.assessment_id')
        .leftJoin('career.assessment_submission as s', 's.assignment_id', 'aa.id')
        .leftJoin('career.assessment_review as r', 'r.submission_id', 's.id')
        .select([
          'aa.id as assignment_id',
          'aa.deadline_at',
          'aa.status',
          'a.title',
          's.id as submission_id',
          's.response_text',
          's.artifact_url',
          's.submitted_at',
          'r.outcome_label',
          'r.feedback_text',
          'r.internal_notes',
        ])
        .where('aa.application_id', '=', applicationId)
        .execute(),
      app.match_evaluation_id
        ? this.matching.getEvaluationById(app.match_evaluation_id)
        : Promise.resolve(null),
    ]);

    return {
      id: app.id,
      referenceCode: app.reference_code,
      status: app.status,
      coverNote: app.cover_note,
      profileSnapshot: app.profile_snapshot,
      submittedAt: app.submitted_at,
      updatedAt: app.updated_at,
      job: { id: app.job_id, title: app.job_title },
      candidateId: app.candidate_id,
      sharedEvidence: evidence.map((e) => ({ id: e.id, ...e.evidence_snapshot })),
      matchEvaluation,
      history: history.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        actorScope: h.actor_scope,
        actorName: h.actor_name,
        reason: h.reason,
        occurredAt: h.occurred_at,
      })),
      internalNotes: notes.map((n) => ({
        id: n.id,
        body: n.body,
        authorName: n.author_name,
        createdAt: n.created_at,
      })),
      interviews: interviews.map((i) => ({
        id: i.id,
        title: i.title,
        mode: i.interview_mode,
        startsAt: i.starts_at,
        endsAt: i.ends_at,
        timezone: i.timezone,
        status: i.status,
      })),
      assessments: assessments.map((a) => ({
        assignmentId: a.assignment_id,
        title: a.title,
        deadlineAt: a.deadline_at,
        status: a.status,
        submissionId: a.submission_id,
        responseText: a.response_text,
        artifactUrl: a.artifact_url,
        submittedAt: a.submitted_at,
        review: a.outcome_label
          ? {
              outcomeLabel: a.outcome_label,
              feedbackText: a.feedback_text,
              internalNotes: a.internal_notes,
            }
          : null,
      })),
    };
  }

  async changeStage(
    employerId: string,
    actorId: string,
    applicationId: string,
    nextStatus: ApplicationStage,
    reason: string | null,
    traceId: string,
  ) {
    await assertEmployerMember(this.database, employerId, actorId, PIPELINE_ROLES);
    const app = await assertEmployerOwnsApplication(this.database, employerId, applicationId);
    if (app.status === 'WITHDRAWN') {
      throw new AppError(409, 'CANDIDATE_WITHDREW', 'Cannot update a withdrawn application.');
    }
    if (app.status === nextStatus) {
      return this.getApplicationDetail(employerId, actorId, applicationId);
    }

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.job_application')
        .set({ status: nextStatus, updated_at: new Date() })
        .where('id', '=', applicationId)
        .execute();
      await tx
        .insertInto('career.application_status_history')
        .values({
          application_id: applicationId,
          previous_status: app.status,
          new_status: nextStatus,
          actor_id: actorId,
          actor_scope: 'EMPLOYER',
          reason,
          visible_to_candidate: true,
        })
        .execute();
      await createNotification(tx, {
        userId: app.candidate_id,
        category: 'APPLICATION_UPDATE',
        title: `Update on ${app.job_title}`,
        body: `Application ${app.reference_code} moved to ${nextStatus.replaceAll('_', ' ')}.`,
        linkPath: `/jobs/applications/${app.id}`,
        sourceType: 'APPLICATION',
        sourceId: app.id,
      });
      await recordAudit(tx, {
        action: 'APPLICATION_STAGE_CHANGED',
        actorId,
        detail: `${app.status}->${nextStatus}`,
        traceId,
      });
    });

    return this.getApplicationDetail(employerId, actorId, applicationId);
  }

  async addInternalNote(employerId: string, actorId: string, applicationId: string, body: string) {
    await assertEmployerMember(this.database, employerId, actorId, PIPELINE_ROLES);
    await assertEmployerOwnsApplication(this.database, employerId, applicationId);
    const row = await this.database
      .insertInto('career.application_note')
      .values({
        application_id: applicationId,
        author_id: actorId,
        scope: 'EMPLOYER_INTERNAL',
        body,
      })
      .returning(['id', 'body', 'created_at'])
      .executeTakeFirstOrThrow();
    return { id: row.id, body: row.body, createdAt: row.created_at };
  }

  async compareApplications(employerId: string, userId: string, applicationIds: string[]) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const rows = await this.database
      .selectFrom('career.job_application as a')
      .innerJoin('career.job as j', 'j.id', 'a.job_id')
      .select([
        'a.id',
        'a.reference_code',
        'a.status',
        'a.profile_snapshot',
        'a.match_evaluation_id',
        'j.title as job_title',
      ])
      .where('j.employer_id', '=', employerId)
      .where('a.id', 'in', applicationIds)
      .execute();
    if (rows.length !== applicationIds.length) {
      throw AppError.notAllowed();
    }
    const items = await Promise.all(
      rows.map(async (r) => ({
        applicationId: r.id,
        referenceCode: r.reference_code,
        jobTitle: r.job_title,
        status: r.status,
        profileSnapshot: r.profile_snapshot,
        matchEvaluation: r.match_evaluation_id
          ? await this.matching.getEvaluationById(r.match_evaluation_id)
          : null,
      })),
    );
    return {
      disclaimer:
        'Missing profile sections indicate information not supplied, not negative assessments. All hiring decisions require human review.',
      items,
    };
  }
}
