import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';
import {
  assertEmployerMember,
  assertEmployerOwnsApplication,
  INTERVIEW_ROLES,
  PIPELINE_ROLES,
} from '../access/org-access.js';
import { createNotification } from '../notifications/notifications.service.js';

@Injectable()
export class RecruitmentOpsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  // --- Assessments ---
  async listAssessments(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const items = await this.database
      .selectFrom('career.assessment as a')
      .leftJoin('career.job as j', 'j.id', 'a.job_id')
      .select([
        'a.id',
        'a.title',
        'a.instructions',
        'a.submission_type',
        'a.estimated_minutes',
        'a.accessibility_notes',
        'a.status',
        'a.created_at',
        'j.id as job_id',
        'j.title as job_title',
      ])
      .where('a.employer_id', '=', employerId)
      .orderBy('a.created_at', 'desc')
      .execute();

    const assignments =
      items.length === 0
        ? []
        : await this.database
            .selectFrom('career.assessment_assignment as aa')
            .innerJoin('career.job_application as app', 'app.id', 'aa.application_id')
            .innerJoin('identity.user_profile as p', 'p.user_id', 'app.candidate_id')
            .leftJoin('career.assessment_submission as s', 's.assignment_id', 'aa.id')
            .leftJoin('career.assessment_review as r', 'r.submission_id', 's.id')
            .select([
              'aa.id as assignment_id',
              'aa.assessment_id',
              'aa.application_id',
              'aa.deadline_at',
              'aa.status',
              'p.display_name as candidate_name',
              's.id as submission_id',
              's.response_text',
              's.artifact_url',
              's.submitted_at',
              'r.outcome_label',
              'r.feedback_text',
              'r.internal_notes',
            ])
            .where(
              'aa.assessment_id',
              'in',
              items.map((i) => i.id),
            )
            .execute();

    const byAssessment = new Map<string, typeof assignments>();
    for (const a of assignments) {
      const list = byAssessment.get(a.assessment_id) ?? [];
      list.push(a);
      byAssessment.set(a.assessment_id, list);
    }

    return {
      items: items.map((i) => ({
        id: i.id,
        title: i.title,
        instructions: i.instructions,
        submissionType: i.submission_type,
        estimatedMinutes: i.estimated_minutes,
        accessibilityNotes: i.accessibility_notes,
        status: i.status,
        createdAt: i.created_at,
        job: i.job_id ? { id: i.job_id, title: i.job_title } : null,
        assignments: (byAssessment.get(i.id) ?? []).map((a) => ({
          assignmentId: a.assignment_id,
          applicationId: a.application_id,
          candidateName: a.candidate_name,
          deadlineAt: a.deadline_at,
          status: a.status,
          submission: a.submission_id
            ? {
                id: a.submission_id,
                responseText: a.response_text,
                artifactUrl: a.artifact_url,
                submittedAt: a.submitted_at,
              }
            : null,
          review: a.outcome_label
            ? {
                outcomeLabel: a.outcome_label,
                feedbackText: a.feedback_text,
                internalNotes: a.internal_notes,
              }
            : null,
        })),
      })),
    };
  }

  async createAssessment(
    employerId: string,
    userId: string,
    input: {
      jobId?: string | null;
      title: string;
      instructions: string;
      submissionType?: 'TEXT' | 'LINK' | 'TEXT_OR_LINK';
      estimatedMinutes?: number | null;
      accessibilityNotes?: string | null;
    },
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const row = await this.database
      .insertInto('career.assessment')
      .values({
        employer_id: employerId,
        job_id: input.jobId ?? null,
        created_by: userId,
        title: input.title,
        instructions: input.instructions,
        submission_type: input.submissionType ?? 'TEXT_OR_LINK',
        estimated_minutes: input.estimatedMinutes ?? null,
        accessibility_notes: input.accessibilityNotes ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, title: row.title, status: row.status };
  }

  async assignAssessment(
    employerId: string,
    userId: string,
    assessmentId: string,
    input: { applicationId: string; deadlineAt: string },
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const asmt = await this.database
      .selectFrom('career.assessment')
      .select(['id', 'title'])
      .where('id', '=', assessmentId)
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    if (!asmt) throw AppError.notFound();
    const app = await assertEmployerOwnsApplication(this.database, employerId, input.applicationId);

    const row = await this.database.transaction().execute(async (tx) => {
      const assigned = await tx
        .insertInto('career.assessment_assignment')
        .values({
          assessment_id: assessmentId,
          application_id: input.applicationId,
          assigned_by: userId,
          deadline_at: new Date(input.deadlineAt),
          status: 'ASSIGNED',
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await createNotification(tx, {
        userId: app.candidate_id,
        category: 'ASSESSMENT',
        title: `Assessment assigned: ${asmt.title}`,
        body: `An assessment was assigned for your ${app.job_title} application.`,
        linkPath: `/jobs/applications/${app.id}`,
        sourceType: 'ASSESSMENT',
        sourceId: assigned.id,
      });
      return assigned;
    });
    return { id: row.id, status: row.status, deadlineAt: row.deadline_at };
  }

  async submitCandidateAssessment(
    candidateId: string,
    assignmentId: string,
    input: { responseText?: string | null; artifactUrl?: string | null },
  ) {
    if (!input.responseText?.trim() && !input.artifactUrl?.trim()) {
      throw AppError.invalid([
        { field: 'responseText', message: 'Provide a written response or a valid link.' },
      ]);
    }
    const row = await this.database
      .selectFrom('career.assessment_assignment as aa')
      .innerJoin('career.job_application as a', 'a.id', 'aa.application_id')
      .select(['aa.id', 'aa.status', 'a.candidate_id'])
      .where('aa.id', '=', assignmentId)
      .executeTakeFirst();
    if (!row || row.candidate_id !== candidateId) throw AppError.notFound();
    if (row.status === 'CANCELLED') {
      throw new AppError(409, 'ASSESSMENT_CANCELLED', 'This assessment was cancelled.');
    }

    const submission = await this.database.transaction().execute(async (tx) => {
      const sub = await tx
        .insertInto('career.assessment_submission')
        .values({
          assignment_id: assignmentId,
          candidate_id: candidateId,
          response_text: input.responseText ?? null,
          artifact_url: input.artifactUrl ?? null,
        })
        .onConflict((oc) =>
          oc.column('assignment_id').doUpdateSet({
            response_text: input.responseText ?? null,
            artifact_url: input.artifactUrl ?? null,
            submitted_at: new Date(),
          }),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      await tx
        .updateTable('career.assessment_assignment')
        .set({ status: 'SUBMITTED', updated_at: new Date() })
        .where('id', '=', assignmentId)
        .execute();
      return sub;
    });

    return { id: submission.id, submittedAt: submission.submitted_at };
  }

  async reviewSubmission(
    employerId: string,
    reviewerId: string,
    submissionId: string,
    input: {
      outcomeLabel: 'STRONG_FIT' | 'MEETS_EXPECTATIONS' | 'NEEDS_DISCUSSION' | 'INSUFFICIENT';
      feedbackText: string;
      internalNotes?: string | null;
    },
  ) {
    await assertEmployerMember(this.database, employerId, reviewerId, PIPELINE_ROLES);
    const sub = await this.database
      .selectFrom('career.assessment_submission as s')
      .innerJoin('career.assessment_assignment as aa', 'aa.id', 's.assignment_id')
      .innerJoin('career.assessment as a', 'a.id', 'aa.assessment_id')
      .select(['s.id', 'aa.id as assignment_id', 'aa.application_id', 's.candidate_id', 'a.title'])
      .where('s.id', '=', submissionId)
      .where('a.employer_id', '=', employerId)
      .executeTakeFirst();
    if (!sub) throw AppError.notFound();

    await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('career.assessment_review')
        .values({
          submission_id: submissionId,
          reviewer_id: reviewerId,
          outcome_label: input.outcomeLabel,
          feedback_text: input.feedbackText,
          internal_notes: input.internalNotes ?? null,
        })
        .onConflict((oc) =>
          oc.column('submission_id').doUpdateSet({
            reviewer_id: reviewerId,
            outcome_label: input.outcomeLabel,
            feedback_text: input.feedbackText,
            internal_notes: input.internalNotes ?? null,
            reviewed_at: new Date(),
          }),
        )
        .execute();
      await tx
        .updateTable('career.assessment_assignment')
        .set({ status: 'REVIEWED', updated_at: new Date() })
        .where('id', '=', sub.assignment_id)
        .execute();
      await createNotification(tx, {
        userId: sub.candidate_id,
        category: 'ASSESSMENT_REVIEWED',
        title: `Assessment reviewed: ${sub.title}`,
        body: 'Reviewer feedback is now available on your application.',
        linkPath: `/jobs/applications/${sub.application_id}`,
        sourceType: 'ASSESSMENT',
        sourceId: sub.assignment_id,
      });
    });

    return { reviewed: true };
  }

  // --- Interviews (timezone-aware with conflict prevention) ---
  async listInterviews(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId, INTERVIEW_ROLES);
    const rows = await this.database
      .selectFrom('career.interview as i')
      .innerJoin('career.job_application as a', 'a.id', 'i.application_id')
      .innerJoin('career.job as j', 'j.id', 'a.job_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'a.candidate_id')
      .select([
        'i.id',
        'i.application_id',
        'i.title',
        'i.interview_mode',
        'i.starts_at',
        'i.ends_at',
        'i.timezone',
        'i.location_or_link',
        'i.instructions',
        'i.status',
        'i.cancellation_reason',
        'j.title as job_title',
        'p.display_name as candidate_name',
      ])
      .where('i.employer_id', '=', employerId)
      .orderBy('i.starts_at', 'desc')
      .execute();

    const ids = rows.map((r) => r.id);
    const feedbackRows =
      ids.length === 0
        ? []
        : await this.database
            .selectFrom('career.interview_feedback as f')
            .leftJoin('identity.user_profile as p', 'p.user_id', 'f.author_id')
            .select([
              'f.id',
              'f.interview_id',
              'f.recommendation',
              'f.strengths',
              'f.concerns',
              'f.notes',
              'f.submitted_at',
              'p.display_name as author_name',
            ])
            .where('f.interview_id', 'in', ids)
            .execute();
    const fbMap = new Map<string, typeof feedbackRows>();
    for (const f of feedbackRows) {
      const list = fbMap.get(f.interview_id) ?? [];
      list.push(f);
      fbMap.set(f.interview_id, list);
    }

    return {
      items: rows.map((r) => ({
        id: r.id,
        applicationId: r.application_id,
        jobTitle: r.job_title,
        candidateName: r.candidate_name,
        title: r.title,
        mode: r.interview_mode,
        startsAt: r.starts_at,
        endsAt: r.ends_at,
        timezone: r.timezone,
        locationOrLink: r.location_or_link,
        instructions: r.instructions,
        status: r.status,
        cancellationReason: r.cancellation_reason,
        feedback: (fbMap.get(r.id) ?? []).map((f) => ({
          id: f.id,
          authorName: f.author_name,
          recommendation: f.recommendation,
          strengths: f.strengths,
          concerns: f.concerns,
          notes: f.notes,
          submittedAt: f.submitted_at,
        })),
      })),
    };
  }

  async scheduleInterview(
    employerId: string,
    actorId: string,
    input: {
      applicationId: string;
      title: string;
      interviewMode: 'VIDEO' | 'PHONE' | 'IN_PERSON' | 'PANEL';
      startsAt: string;
      endsAt: string;
      timezone: string;
      locationOrLink?: string | null;
      instructions?: string | null;
      interviewerId?: string | null;
    },
  ) {
    await assertEmployerMember(this.database, employerId, actorId, PIPELINE_ROLES);
    const app = await assertEmployerOwnsApplication(this.database, employerId, input.applicationId);
    const start = new Date(input.startsAt);
    const end = new Date(input.endsAt);
    if (end.getTime() <= start.getTime()) {
      throw AppError.invalid([{ field: 'endsAt', message: 'End time must be after start time.' }]);
    }

    // Conflict check for overlapping candidate interviews.
    const conflict = await this.database
      .selectFrom('career.interview as i')
      .innerJoin('career.job_application as a', 'a.id', 'i.application_id')
      .select('i.id')
      .where('a.candidate_id', '=', app.candidate_id)
      .where('i.status', 'in', ['SCHEDULED', 'RESCHEDULED'])
      .where('i.starts_at', '<', end)
      .where('i.ends_at', '>', start)
      .executeTakeFirst();
    if (conflict) {
      throw new AppError(
        409,
        'SCHEDULE_CONFLICT',
        'This candidate already has an overlapping interview scheduled.',
      );
    }

    const row = await this.database.transaction().execute(async (tx) => {
      const iv = await tx
        .insertInto('career.interview')
        .values({
          application_id: input.applicationId,
          employer_id: employerId,
          scheduled_by: actorId,
          title: input.title,
          interview_mode: input.interviewMode,
          starts_at: start,
          ends_at: end,
          timezone: input.timezone,
          location_or_link: input.locationOrLink ?? null,
          instructions: input.instructions ?? null,
          status: 'SCHEDULED',
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await tx
        .insertInto('career.interview_participant')
        .values({
          interview_id: iv.id,
          user_id: app.candidate_id,
          participant_role: 'CANDIDATE',
          response_status: 'PENDING',
        })
        .execute();

      if (input.interviewerId) {
        await tx
          .insertInto('career.interview_participant')
          .values({
            interview_id: iv.id,
            user_id: input.interviewerId,
            participant_role: 'INTERVIEWER',
            response_status: 'CONFIRMED',
          })
          .onConflict((oc) => oc.columns(['interview_id', 'user_id']).doNothing())
          .execute();
      }

      await createNotification(tx, {
        userId: app.candidate_id,
        category: 'INTERVIEW',
        title: `Interview scheduled: ${input.title}`,
        body: `Scheduled for ${app.job_title} (${input.interviewMode}, ${input.timezone}).`,
        linkPath: `/jobs/applications/${app.id}`,
        sourceType: 'INTERVIEW',
        sourceId: iv.id,
      });
      return iv;
    });
    return { id: row.id, status: row.status, startsAt: row.starts_at, endsAt: row.ends_at };
  }

  async updateInterview(
    employerId: string,
    actorId: string,
    interviewId: string,
    input: {
      startsAt?: string;
      endsAt?: string;
      timezone?: string;
      locationOrLink?: string | null;
      instructions?: string | null;
      status?: 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
      cancellationReason?: string | null;
    },
  ) {
    await assertEmployerMember(this.database, employerId, actorId, PIPELINE_ROLES);
    const existing = await this.database
      .selectFrom('career.interview')
      .selectAll()
      .where('id', '=', interviewId)
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    if (!existing) throw AppError.notFound();

    const start = input.startsAt ? new Date(input.startsAt) : existing.starts_at;
    const end = input.endsAt ? new Date(input.endsAt) : existing.ends_at;
    if (end.getTime() <= start.getTime()) {
      throw AppError.invalid([{ field: 'endsAt', message: 'End time must be after start time.' }]);
    }

    const updated = await this.database
      .updateTable('career.interview')
      .set({
        starts_at: start,
        ends_at: end,
        ...(input.timezone ? { timezone: input.timezone } : {}),
        ...(input.locationOrLink !== undefined ? { location_or_link: input.locationOrLink } : {}),
        ...(input.instructions !== undefined ? { instructions: input.instructions } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(input.cancellationReason !== undefined
          ? { cancellation_reason: input.cancellationReason }
          : {}),
        updated_at: new Date(),
      })
      .where('id', '=', interviewId)
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: updated.id, status: updated.status, startsAt: updated.starts_at };
  }

  async submitInterviewFeedback(
    employerId: string,
    authorId: string,
    interviewId: string,
    input: {
      recommendation: 'ADVANCE' | 'HOLD' | 'DO_NOT_ADVANCE';
      strengths?: string | null;
      concerns?: string | null;
      notes?: string | null;
    },
  ) {
    await assertEmployerMember(this.database, employerId, authorId, INTERVIEW_ROLES);
    const iv = await this.database
      .selectFrom('career.interview')
      .select('id')
      .where('id', '=', interviewId)
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    if (!iv) throw AppError.notFound();

    const row = await this.database
      .insertInto('career.interview_feedback')
      .values({
        interview_id: interviewId,
        author_id: authorId,
        recommendation: input.recommendation,
        strengths: input.strengths ?? null,
        concerns: input.concerns ?? null,
        notes: input.notes ?? null,
      })
      .onConflict((oc) =>
        oc.columns(['interview_id', 'author_id']).doUpdateSet({
          recommendation: input.recommendation,
          strengths: input.strengths ?? null,
          concerns: input.concerns ?? null,
          notes: input.notes ?? null,
          submitted_at: new Date(),
        }),
      )
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, recommendation: row.recommendation };
  }

  // --- Talent Pools ---
  async listPools(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const pools = await this.database
      .selectFrom('career.talent_pool')
      .selectAll()
      .where('employer_id', '=', employerId)
      .orderBy('created_at', 'desc')
      .execute();
    const poolIds = pools.map((p) => p.id);
    const members =
      poolIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.talent_pool_candidate as pc')
            .innerJoin('identity.user_profile as p', 'p.user_id', 'pc.candidate_id')
            .select([
              'pc.id',
              'pc.pool_id',
              'pc.candidate_id',
              'pc.tags',
              'pc.availability_note',
              'pc.added_at',
              'p.display_name',
              'p.headline',
            ])
            .where('pc.pool_id', 'in', poolIds)
            .execute();
    const byPool = new Map<string, typeof members>();
    for (const m of members) {
      const list = byPool.get(m.pool_id) ?? [];
      list.push(m);
      byPool.set(m.pool_id, list);
    }
    return {
      items: pools.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        createdAt: p.created_at,
        candidates: (byPool.get(p.id) ?? []).map((m) => ({
          id: m.id,
          candidateId: m.candidate_id,
          displayName: m.display_name,
          headline: m.headline,
          tags: m.tags,
          availabilityNote: m.availability_note,
          addedAt: m.added_at,
        })),
      })),
    };
  }

  async createPool(
    employerId: string,
    userId: string,
    input: { name: string; description?: string | null },
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const row = await this.database
      .insertInto('career.talent_pool')
      .values({
        employer_id: employerId,
        name: input.name,
        description: input.description ?? null,
        created_by: userId,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, name: row.name, description: row.description };
  }

  async addCandidateToPool(
    employerId: string,
    userId: string,
    poolId: string,
    input: { candidateId: string; tags?: string[]; availabilityNote?: string | null },
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const pool = await this.database
      .selectFrom('career.talent_pool')
      .select('id')
      .where('id', '=', poolId)
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    if (!pool) throw AppError.notFound();

    // Only allow saving candidates who are discoverable or applied to this employer.
    const [disc, applied] = await Promise.all([
      this.database
        .selectFrom('career.candidate_discoverability')
        .select('is_discoverable')
        .where('user_id', '=', input.candidateId)
        .executeTakeFirst(),
      this.database
        .selectFrom('career.job_application as a')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .select('a.id')
        .where('j.employer_id', '=', employerId)
        .where('a.candidate_id', '=', input.candidateId)
        .executeTakeFirst(),
    ]);
    if (!disc?.is_discoverable && !applied) {
      throw AppError.notAllowed();
    }

    const row = await this.database
      .insertInto('career.talent_pool_candidate')
      .values({
        pool_id: poolId,
        candidate_id: input.candidateId,
        added_by: userId,
        tags: input.tags ?? [],
        availability_note: input.availabilityNote ?? null,
      })
      .onConflict((oc) =>
        oc.columns(['pool_id', 'candidate_id']).doUpdateSet({
          tags: input.tags ?? [],
          availability_note: input.availabilityNote ?? null,
        }),
      )
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, candidateId: row.candidate_id };
  }

  async removeCandidateFromPool(
    employerId: string,
    userId: string,
    poolId: string,
    candidateId: string,
  ) {
    await assertEmployerMember(this.database, employerId, userId, PIPELINE_ROLES);
    const pool = await this.database
      .selectFrom('career.talent_pool')
      .select('id')
      .where('id', '=', poolId)
      .where('employer_id', '=', employerId)
      .executeTakeFirst();
    if (!pool) throw AppError.notFound();
    await this.database
      .deleteFrom('career.talent_pool_candidate')
      .where('pool_id', '=', poolId)
      .where('candidate_id', '=', candidateId)
      .execute();
    return { removed: true };
  }

  async addPoolNote(employerId: string, actorId: string, poolCandidateId: string, body: string) {
    await assertEmployerMember(this.database, employerId, actorId, PIPELINE_ROLES);
    const row = await this.database
      .selectFrom('career.talent_pool_candidate as pc')
      .innerJoin('career.talent_pool as p', 'p.id', 'pc.pool_id')
      .select('pc.id')
      .where('pc.id', '=', poolCandidateId)
      .where('p.employer_id', '=', employerId)
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    const note = await this.database
      .insertInto('career.talent_pool_note')
      .values({ pool_candidate_id: poolCandidateId, author_id: actorId, body })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: note.id, body: note.body, createdAt: note.created_at };
  }

  // --- Hiring Analytics (100% SQL-aggregated for this employer) ---
  async getAnalytics(employerId: string, userId: string) {
    await assertEmployerMember(this.database, employerId, userId);

    const [jobsByStatus, appsByStage, interviewsByStatus, jobStats] = await Promise.all([
      this.database
        .selectFrom('career.job')
        .select(['status', (eb) => eb.fn.count<string>('id').as('count')])
        .where('employer_id', '=', employerId)
        .groupBy('status')
        .execute(),
      this.database
        .selectFrom('career.job_application as a')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .select(['a.status', (eb) => eb.fn.count<string>('a.id').as('count')])
        .where('j.employer_id', '=', employerId)
        .groupBy('a.status')
        .execute(),
      this.database
        .selectFrom('career.interview')
        .select(['status', (eb) => eb.fn.count<string>('id').as('count')])
        .where('employer_id', '=', employerId)
        .groupBy('status')
        .execute(),
      this.database
        .selectFrom('career.job as j')
        .leftJoin('career.job_application as a', 'a.job_id', 'j.id')
        .select([
          'j.id',
          'j.title',
          'j.status',
          (eb) => eb.fn.count<string>('a.id').as('applications'),
        ])
        .where('j.employer_id', '=', employerId)
        .groupBy(['j.id', 'j.title', 'j.status'])
        .orderBy('applications', 'desc')
        .execute(),
    ]);

    const jMap = Object.fromEntries(jobsByStatus.map((r) => [r.status, Number(r.count)]));
    const aMap = Object.fromEntries(appsByStage.map((r) => [r.status, Number(r.count)]));
    const iMap = Object.fromEntries(interviewsByStatus.map((r) => [r.status, Number(r.count)]));

    return {
      totals: {
        jobs: Object.values(jMap).reduce((s, n) => s + n, 0),
        activeJobs: jMap.PUBLISHED ?? 0,
        applications: Object.values(aMap).reduce((s, n) => s + n, 0),
        interviews: Object.values(iMap).reduce((s, n) => s + n, 0),
        selected: aMap.SELECTED ?? 0,
      },
      jobsByStatus: jMap,
      applicationsByStage: aMap,
      interviewsByStatus: iMap,
      jobBreakdown: jobStats.map((r) => ({
        jobId: r.id,
        title: r.title,
        status: r.status,
        applications: Number(r.applications),
      })),
    };
  }
}
