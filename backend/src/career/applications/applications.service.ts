import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { DnaService } from '../dna/dna.service.js';
import { PlatformIntegrationsService } from '../integrations/adapters.js';
import { MatchingService } from '../matching/matching.service.js';
import {
  createNotification,
  NotificationsService,
} from '../notifications/notifications.service.js';

@Injectable()
export class ApplicationsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(DnaService) private readonly dna: DnaService,
    @Inject(MatchingService) private readonly matching: MatchingService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
    @Inject(PlatformIntegrationsService)
    private readonly integrations: PlatformIntegrationsService,
  ) {}

  // --- Career Home Dashboard (100% DB-backed, zero fake numbers) ---
  async getCandidateDashboard(candidateId: string) {
    const [
      fullDna,
      appCounts,
      upcomingInterviews,
      savedCount,
      notifData,
      activeRoadmaps,
      pendingInvites,
      recommendedJobs,
      learningCatalog,
      recentHistory,
    ] = await Promise.all([
      this.dna.getFullDna(candidateId),
      this.database
        .selectFrom('career.job_application')
        .select(['status', (eb) => eb.fn.count<string>('id').as('count')])
        .where('candidate_id', '=', candidateId)
        .groupBy('status')
        .execute(),
      this.database
        .selectFrom('career.interview as i')
        .innerJoin('career.job_application as a', 'a.id', 'i.application_id')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
        .select([
          'i.id',
          'i.title',
          'i.interview_mode',
          'i.starts_at',
          'i.ends_at',
          'i.timezone',
          'i.status',
          'j.title as job_title',
          'e.name as employer_name',
        ])
        .where('a.candidate_id', '=', candidateId)
        .where('i.status', 'in', ['SCHEDULED', 'RESCHEDULED'])
        .where('i.starts_at', '>=', new Date())
        .orderBy('i.starts_at', 'asc')
        .limit(5)
        .execute(),
      this.database
        .selectFrom('career.saved_opportunity')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .where('user_id', '=', candidateId)
        .executeTakeFirst(),
      this.notifications.listForUser(candidateId, 8),
      this.database
        .selectFrom('career.career_roadmap')
        .select(['id', 'target_role_title', 'horizon_months', 'status'])
        .where('user_id', '=', candidateId)
        .where('status', '=', 'ACTIVE')
        .execute(),
      this.database
        .selectFrom('career.employer_invitation')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .where('candidate_id', '=', candidateId)
        .where('status', '=', 'PENDING')
        .executeTakeFirst(),
      this.database
        .selectFrom('career.job as j')
        .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
        .select([
          'j.id',
          'j.title',
          'j.work_arrangement',
          'j.employment_type',
          'j.location_city',
          'j.location_state',
          'j.verification_status',
          'j.is_demo',
          'j.published_at',
          'e.name as employer_name',
        ])
        .where('j.status', '=', 'PUBLISHED')
        .orderBy('j.published_at', 'desc')
        .limit(6)
        .execute(),
      this.integrations.listLearningResources(),
      this.database
        .selectFrom('career.application_status_history as h')
        .innerJoin('career.job_application as a', 'a.id', 'h.application_id')
        .innerJoin('career.job as j', 'j.id', 'a.job_id')
        .select([
          'h.id',
          'h.new_status',
          'h.occurred_at',
          'a.id as application_id',
          'a.reference_code',
          'j.title as job_title',
        ])
        .where('a.candidate_id', '=', candidateId)
        .where('h.visible_to_candidate', '=', true)
        .orderBy('h.occurred_at', 'desc')
        .limit(6)
        .execute(),
    ]);

    // Roadmap step completion progress
    let roadmapStepsDone = 0;
    let roadmapStepsTotal = 0;
    if (activeRoadmaps.length > 0) {
      const steps = await this.database
        .selectFrom('career.career_roadmap_step')
        .select(['status'])
        .where(
          'roadmap_id',
          'in',
          activeRoadmaps.map((r) => r.id),
        )
        .execute();
      roadmapStepsTotal = steps.length;
      roadmapStepsDone = steps.filter((s) => s.status === 'COMPLETED').length;
    }

    const candidateSkillIds = new Set(fullDna.skills.map((s) => s.skillId));
    const recommendedLearning = learningCatalog
      .filter((r) => r.skillId === null || !candidateSkillIds.has(r.skillId))
      .slice(0, 4);

    const statusCounts = Object.fromEntries(appCounts.map((r) => [r.status, Number(r.count)]));
    const totalApplications = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);

    const nextActions: { title: string; description: string; to: string }[] = [];
    if (fullDna.skills.length === 0) {
      nextActions.push({
        title: 'Add your first skills to Career DNA',
        description: 'Link projects and proof so Proof-to-Job matching can explain your strengths.',
        to: '/jobs/career-dna',
      });
    } else if (fullDna.skills.every((s) => s.evidence.length === 0)) {
      nextActions.push({
        title: 'Link supporting evidence to a skill',
        description: 'Adding project links upgrades skills from Self-reported to Evidence linked.',
        to: '/jobs/career-dna',
      });
    }
    if (fullDna.goals.length === 0) {
      nextActions.push({
        title: 'Set a target role in Career Twin',
        description: 'Generate a transparent, rules-based development roadmap.',
        to: '/jobs/career-twin',
      });
    }
    if (totalApplications === 0) {
      nextActions.push({
        title: 'Explore verified opportunities',
        description: 'Search jobs, inspect Proof-to-Job fit, and submit your first application.',
        to: '/jobs/explore',
      });
    }
    if (Number(pendingInvites?.count ?? 0) > 0) {
      nextActions.push({
        title: 'Review employer invitations',
        description: `You have ${pendingInvites?.count} pending reverse-hiring invitation(s).`,
        to: '/jobs/saved?tab=invitations',
      });
    }

    const primaryGoal = fullDna.goals.find((g) => g.status === 'ACTIVE') ?? null;

    return {
      identity: fullDna.identity,
      completion: fullDna.completion,
      careerProfile: fullDna.careerProfile,
      primaryGoal,
      skillsSummary: {
        total: fullDna.skills.length,
        verified: fullDna.skills.filter((s) => s.evidenceStatus === 'VERIFIED').length,
        evidenceLinked: fullDna.skills.filter((s) => s.evidenceStatus !== 'SELF_REPORTED').length,
        selfReported: fullDna.skills.filter((s) => s.evidenceStatus === 'SELF_REPORTED').length,
      },
      applicationsSummary: {
        total: totalApplications,
        byStatus: statusCounts,
      },
      savedJobsCount: Number(savedCount?.count ?? 0),
      pendingInvitationsCount: Number(pendingInvites?.count ?? 0),
      developmentProgress: {
        activeRoadmaps: activeRoadmaps.length,
        stepsDone: roadmapStepsDone,
        stepsTotal: roadmapStepsTotal,
      },
      upcomingInterviews: upcomingInterviews.map((i) => ({
        id: i.id,
        title: i.title,
        mode: i.interview_mode,
        startsAt: i.starts_at,
        endsAt: i.ends_at,
        timezone: i.timezone,
        status: i.status,
        jobTitle: i.job_title,
        employerName: i.employer_name,
      })),
      recommendedJobs: recommendedJobs.map((j) => ({
        id: j.id,
        title: j.title,
        employerName: j.employer_name,
        workArrangement: j.work_arrangement,
        employmentType: j.employment_type,
        locationCity: j.location_city,
        locationState: j.location_state,
        verificationStatus: j.verification_status,
        isDemo: j.is_demo,
        publishedAt: j.published_at,
      })),
      recommendedLearning,
      recentActivity: recentHistory.map((h) => ({
        id: h.id,
        applicationId: h.application_id,
        referenceCode: h.reference_code,
        jobTitle: h.job_title,
        newStatus: h.new_status,
        occurredAt: h.occurred_at,
      })),
      notifications: notifData,
      nextActions,
      integrations: this.integrations.getStatuses(),
    };
  }

  // --- Saved opportunities ---
  async listSavedJobs(userId: string) {
    const rows = await this.database
      .selectFrom('career.saved_opportunity as s')
      .innerJoin('career.job as j', 'j.id', 's.job_id')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .select([
        's.id as saved_id',
        's.note',
        's.saved_at',
        'j.id as job_id',
        'j.title',
        'j.status as job_status',
        'j.work_arrangement',
        'j.employment_type',
        'j.experience_level',
        'j.salary_min',
        'j.salary_max',
        'j.salary_currency',
        'j.salary_period',
        'j.salary_disclosed',
        'j.location_city',
        'j.location_state',
        'j.application_deadline',
        'j.verification_status',
        'j.is_demo',
        'e.id as employer_id',
        'e.name as employer_name',
        'e.verification_status as employer_verification_status',
      ])
      .where('s.user_id', '=', userId)
      .orderBy('s.saved_at', 'desc')
      .execute();

    const jobIds = rows.map((r) => r.job_id);
    const appliedRows =
      jobIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.job_application')
            .select('job_id')
            .where('candidate_id', '=', userId)
            .where('job_id', 'in', jobIds)
            .execute();
    const appliedSet = new Set(appliedRows.map((a) => a.job_id));

    return {
      items: rows.map((r) => ({
        savedId: r.saved_id,
        note: r.note,
        savedAt: r.saved_at,
        applied: appliedSet.has(r.job_id),
        job: {
          id: r.job_id,
          title: r.title,
          status: r.job_status,
          employerName: r.employer_name,
          employerVerificationStatus: r.employer_verification_status,
          workArrangement: r.work_arrangement,
          employmentType: r.employment_type,
          experienceLevel: r.experience_level,
          salary: r.salary_disclosed
            ? {
                min: r.salary_min,
                max: r.salary_max,
                currency: r.salary_currency,
                period: r.salary_period,
              }
            : null,
          locationCity: r.location_city,
          locationState: r.location_state,
          applicationDeadline: r.application_deadline,
          verificationStatus: r.verification_status,
          isDemo: r.is_demo,
        },
      })),
    };
  }

  async saveJob(userId: string, jobId: string, note?: string | null) {
    const job = await this.database
      .selectFrom('career.job')
      .select('id')
      .where('id', '=', jobId)
      .where('status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!job) throw AppError.notFound();
    const row = await this.database
      .insertInto('career.saved_opportunity')
      .values({ user_id: userId, job_id: jobId, note: note ?? null })
      .onConflict((oc) => oc.columns(['user_id', 'job_id']).doUpdateSet({ note: note ?? null }))
      .returningAll()
      .executeTakeFirstOrThrow();
    return { savedId: row.id, jobId: row.job_id, note: row.note, savedAt: row.saved_at };
  }

  async unsaveJob(userId: string, jobId: string) {
    await this.database
      .deleteFrom('career.saved_opportunity')
      .where('user_id', '=', userId)
      .where('job_id', '=', jobId)
      .execute();
    return { saved: false };
  }

  // --- Job Application Submission ---
  async submitApplication(
    candidateId: string,
    jobId: string,
    input: {
      coverNote?: string | null;
      skillEvidenceIds?: string[];
      projectEvidenceIds?: string[];
    },
    traceId: string,
  ) {
    const job = await this.database
      .selectFrom('career.job as j')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .select([
        'j.id',
        'j.title',
        'j.employer_id',
        'j.status',
        'j.application_deadline',
        'e.name as employer_name',
      ])
      .where('j.id', '=', jobId)
      .executeTakeFirst();
    if (!job || job.status !== 'PUBLISHED') {
      throw AppError.notFound();
    }
    if (job.application_deadline && job.application_deadline.getTime() < Date.now()) {
      throw new AppError(
        409,
        'DEADLINE_PASSED',
        'The application deadline for this job has passed.',
      );
    }

    const existing = await this.database
      .selectFrom('career.job_application')
      .select('id')
      .where('job_id', '=', jobId)
      .where('candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (existing) {
      throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied to this job.');
    }

    const [fullDna, matchEval] = await Promise.all([
      this.dna.getFullDna(candidateId),
      this.matching.evaluateAndPersist(jobId, candidateId),
    ]);

    const selectedSkillEvIds = input.skillEvidenceIds ?? [];
    const selectedProjEvIds = input.projectEvidenceIds ?? [];

    const allowedSkillEvs =
      selectedSkillEvIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.skill_evidence')
            .selectAll()
            .where('user_id', '=', candidateId)
            .where('id', 'in', selectedSkillEvIds)
            .execute();

    const allowedProjEvs =
      selectedProjEvIds.length === 0
        ? []
        : await this.database
            .selectFrom('career.project_evidence')
            .selectAll()
            .where('user_id', '=', candidateId)
            .where('id', 'in', selectedProjEvIds)
            .execute();

    const profileSnapshot = {
      displayName: fullDna.identity.displayName,
      headline: fullDna.identity.headline,
      summary: fullDna.identity.summary,
      city: fullDna.identity.city,
      state: fullDna.identity.state,
      targetRole: fullDna.careerProfile.targetRole,
      yearsExperience: fullDna.careerProfile.yearsExperience,
      availabilityStatus: fullDna.careerProfile.availabilityStatus,
      resumeUrl: fullDna.careerProfile.resumeUrl,
      portfolioUrl: fullDna.careerProfile.portfolioUrl,
      githubUrl: fullDna.careerProfile.githubUrl,
      skills: fullDna.skills.map((s) => ({
        name: s.name,
        proficiencyLevel: s.proficiencyLevel,
        evidenceStatus: s.evidenceStatus,
      })),
      education: fullDna.education.map((e) => ({
        institution: e.institution,
        degree: e.degree,
        fieldOfStudy: e.fieldOfStudy,
        startDate: e.startDate,
        endDate: e.endDate,
      })),
      experience: fullDna.experience.map((e) => ({
        company: e.company,
        roleTitle: e.roleTitle,
        startDate: e.startDate,
        endDate: e.endDate,
      })),
      certifications: fullDna.certifications.map((c) => ({
        name: c.name,
        issuer: c.issuer,
        verificationStatus: c.verificationStatus,
      })),
    };

    try {
      const created = await this.database.transaction().execute(async (tx) => {
        const seqRes = await sql<{
          val: string;
        }>`select nextval('career.application_ref_seq') as val`.execute(tx);
        const year = new Date().getUTCFullYear();
        const refCode = `UC-${year}-${String(seqRes.rows[0]?.val ?? '1001').padStart(5, '0')}`;

        const app = await tx
          .insertInto('career.job_application')
          .values({
            reference_code: refCode,
            job_id: jobId,
            candidate_id: candidateId,
            status: 'SUBMITTED',
            cover_note: input.coverNote ?? null,
            profile_snapshot: profileSnapshot,
            match_evaluation_id: matchEval.evaluationId,
          })
          .returningAll()
          .executeTakeFirstOrThrow();

        const evInserts = [
          ...allowedSkillEvs.map((ev) => ({
            application_id: app.id,
            skill_evidence_id: ev.id,
            project_evidence_id: ev.project_evidence_id,
            evidence_snapshot: {
              kind: 'SKILL_EVIDENCE',
              title: ev.title,
              evidenceType: ev.evidence_type,
              evidenceUrl: ev.evidence_url,
              contributionNote: ev.contribution_note,
              reviewStatus: ev.review_status,
            },
          })),
          ...allowedProjEvs.map((pe) => ({
            application_id: app.id,
            skill_evidence_id: null,
            project_evidence_id: pe.id,
            evidence_snapshot: {
              kind: 'PROJECT_EVIDENCE',
              title: pe.title,
              summary: pe.summary,
              contribution: pe.contribution,
              repoUrl: pe.repo_url,
              liveUrl: pe.live_url,
              portfolioUrl: pe.portfolio_url,
            },
          })),
        ];
        if (evInserts.length > 0) {
          await tx.insertInto('career.application_evidence').values(evInserts).execute();
        }

        await tx
          .insertInto('career.application_status_history')
          .values({
            application_id: app.id,
            previous_status: null,
            new_status: 'SUBMITTED',
            actor_id: candidateId,
            actor_scope: 'CANDIDATE',
            reason: 'Application submitted',
            visible_to_candidate: true,
          })
          .execute();

        await createNotification(tx, {
          userId: candidateId,
          category: 'APPLICATION',
          title: `Application submitted: ${job.title}`,
          body: `Reference ${refCode} received for ${job.title} at ${job.employer_name}.`,
          linkPath: `/jobs/applications/${app.id}`,
          sourceType: 'APPLICATION',
          sourceId: app.id,
        });

        // Notify active employer members (owners/admins/recruiters).
        const recruiters = await tx
          .selectFrom('career.employer_member')
          .select('user_id')
          .where('employer_id', '=', job.employer_id)
          .where('status', '=', 'ACTIVE')
          .where('org_role', 'in', ['OWNER', 'ADMIN', 'RECRUITER'])
          .execute();
        for (const member of recruiters) {
          await createNotification(tx, {
            userId: member.user_id,
            category: 'NEW_APPLICANT',
            title: `New application for ${job.title}`,
            body: `${fullDna.identity.displayName} submitted application ${refCode}.`,
            linkPath: `/employer/pipeline/${app.id}`,
            sourceType: 'APPLICATION',
            sourceId: app.id,
          });
        }

        await recordAudit(tx, {
          action: 'APPLICATION_SUBMITTED',
          actorId: candidateId,
          detail: refCode,
          traceId,
        });

        return app;
      });

      return this.getCandidateApplication(candidateId, created.id);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied to this job.');
      }
      throw error;
    }
  }

  async listCandidateApplications(candidateId: string, status?: string) {
    let query = this.database
      .selectFrom('career.job_application as a')
      .innerJoin('career.job as j', 'j.id', 'a.job_id')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .select([
        'a.id',
        'a.reference_code',
        'a.status',
        'a.submitted_at',
        'a.updated_at',
        'a.withdrawn_at',
        'j.id as job_id',
        'j.title as job_title',
        'j.work_arrangement',
        'j.employment_type',
        'j.location_city',
        'j.location_state',
        'e.name as employer_name',
        'e.verification_status as employer_verification_status',
      ])
      .where('a.candidate_id', '=', candidateId)
      .orderBy('a.submitted_at', 'desc');
    if (status) {
      query = query.where('a.status', '=', status as never);
    }
    const rows = await query.execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        referenceCode: r.reference_code,
        status: r.status,
        submittedAt: r.submitted_at,
        updatedAt: r.updated_at,
        withdrawnAt: r.withdrawn_at,
        job: {
          id: r.job_id,
          title: r.job_title,
          employerName: r.employer_name,
          employerVerificationStatus: r.employer_verification_status,
          workArrangement: r.work_arrangement,
          employmentType: r.employment_type,
          locationCity: r.location_city,
          locationState: r.location_state,
        },
      })),
    };
  }

  async getCandidateApplication(candidateId: string, applicationId: string) {
    const app = await this.database
      .selectFrom('career.job_application as a')
      .innerJoin('career.job as j', 'j.id', 'a.job_id')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .select([
        'a.id',
        'a.reference_code',
        'a.status',
        'a.cover_note',
        'a.recruiter_contact_ref',
        'a.profile_snapshot',
        'a.match_evaluation_id',
        'a.submitted_at',
        'a.updated_at',
        'a.withdrawn_at',
        'j.id as job_id',
        'j.title as job_title',
        'j.work_arrangement',
        'j.employment_type',
        'j.location_city',
        'j.location_state',
        'j.verification_status as job_verification_status',
        'e.id as employer_id',
        'e.name as employer_name',
        'e.verification_status as employer_verification_status',
      ])
      .where('a.id', '=', applicationId)
      .where('a.candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (!app) throw AppError.notFound();

    const [evidence, timeline, notes, reminders, interviews, assessments, matchEvaluation] =
      await Promise.all([
        this.database
          .selectFrom('career.application_evidence')
          .select(['id', 'evidence_snapshot'])
          .where('application_id', '=', applicationId)
          .execute(),
        this.database
          .selectFrom('career.application_status_history')
          .select(['id', 'previous_status', 'new_status', 'actor_scope', 'reason', 'occurred_at'])
          .where('application_id', '=', applicationId)
          .where('visible_to_candidate', '=', true)
          .orderBy('occurred_at', 'asc')
          .execute(),
        // STRICT SECURITY: candidates ONLY ever see CANDIDATE_PRIVATE notes.
        this.database
          .selectFrom('career.application_note')
          .select(['id', 'body', 'created_at', 'updated_at'])
          .where('application_id', '=', applicationId)
          .where('scope', '=', 'CANDIDATE_PRIVATE')
          .where('author_id', '=', candidateId)
          .orderBy('created_at', 'desc')
          .execute(),
        this.database
          .selectFrom('career.application_reminder')
          .select(['id', 'remind_at', 'note', 'completed_at', 'created_at'])
          .where('application_id', '=', applicationId)
          .where('user_id', '=', candidateId)
          .orderBy('remind_at', 'asc')
          .execute(),
        this.database
          .selectFrom('career.interview')
          .select([
            'id',
            'title',
            'interview_mode',
            'starts_at',
            'ends_at',
            'timezone',
            'location_or_link',
            'instructions',
            'status',
            'cancellation_reason',
          ])
          .where('application_id', '=', applicationId)
          .orderBy('starts_at', 'desc')
          .execute(),
        this.database
          .selectFrom('career.assessment_assignment as aa')
          .innerJoin('career.assessment as asmt', 'asmt.id', 'aa.assessment_id')
          .leftJoin('career.assessment_submission as sub', 'sub.assignment_id', 'aa.id')
          .leftJoin('career.assessment_review as rev', 'rev.submission_id', 'sub.id')
          .select([
            'aa.id as assignment_id',
            'aa.deadline_at',
            'aa.status',
            'asmt.title',
            'asmt.instructions',
            'asmt.submission_type',
            'asmt.estimated_minutes',
            'asmt.accessibility_notes',
            'sub.response_text',
            'sub.artifact_url',
            'sub.submitted_at',
            'rev.outcome_label',
            'rev.feedback_text',
            'rev.reviewed_at',
          ])
          .where('aa.application_id', '=', applicationId)
          .orderBy('aa.assigned_at', 'desc')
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
      recruiterContactRef: app.recruiter_contact_ref,
      profileSnapshot: app.profile_snapshot,
      submittedAt: app.submitted_at,
      updatedAt: app.updated_at,
      withdrawnAt: app.withdrawn_at,
      job: {
        id: app.job_id,
        title: app.job_title,
        employerId: app.employer_id,
        employerName: app.employer_name,
        employerVerificationStatus: app.employer_verification_status,
        jobVerificationStatus: app.job_verification_status,
        workArrangement: app.work_arrangement,
        employmentType: app.employment_type,
        locationCity: app.location_city,
        locationState: app.location_state,
      },
      sharedEvidence: evidence.map((e) => ({ id: e.id, ...e.evidence_snapshot })),
      matchEvaluation,
      timeline: timeline.map((t) => ({
        id: t.id,
        previousStatus: t.previous_status,
        newStatus: t.new_status,
        actorScope: t.actor_scope,
        reason: t.reason,
        occurredAt: t.occurred_at,
      })),
      notes: notes.map((n) => ({
        id: n.id,
        body: n.body,
        createdAt: n.created_at,
        updatedAt: n.updated_at,
      })),
      reminders: reminders.map((r) => ({
        id: r.id,
        remindAt: r.remind_at,
        note: r.note,
        completedAt: r.completed_at,
      })),
      interviews: interviews.map((i) => ({
        id: i.id,
        title: i.title,
        mode: i.interview_mode,
        startsAt: i.starts_at,
        endsAt: i.ends_at,
        timezone: i.timezone,
        locationOrLink: i.location_or_link,
        instructions: i.instructions,
        status: i.status,
        cancellationReason: i.cancellation_reason,
      })),
      assessments: assessments.map((a) => ({
        assignmentId: a.assignment_id,
        title: a.title,
        instructions: a.instructions,
        submissionType: a.submission_type,
        estimatedMinutes: a.estimated_minutes,
        accessibilityNotes: a.accessibility_notes,
        deadlineAt: a.deadline_at,
        status: a.status,
        submission: a.submitted_at
          ? {
              responseText: a.response_text,
              artifactUrl: a.artifact_url,
              submittedAt: a.submitted_at,
            }
          : null,
        review: a.reviewed_at
          ? {
              outcomeLabel: a.outcome_label,
              feedbackText: a.feedback_text,
              reviewedAt: a.reviewed_at,
            }
          : null,
      })),
    };
  }

  async withdrawApplication(
    candidateId: string,
    applicationId: string,
    reason: string | null,
    traceId: string,
  ) {
    const app = await this.database
      .selectFrom('career.job_application')
      .select(['id', 'status', 'reference_code'])
      .where('id', '=', applicationId)
      .where('candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (!app) throw AppError.notFound();
    if (app.status === 'WITHDRAWN') {
      throw new AppError(409, 'ALREADY_WITHDRAWN', 'This application is already withdrawn.');
    }
    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.job_application')
        .set({ status: 'WITHDRAWN', withdrawn_at: new Date(), updated_at: new Date() })
        .where('id', '=', applicationId)
        .execute();
      await tx
        .insertInto('career.application_status_history')
        .values({
          application_id: applicationId,
          previous_status: app.status,
          new_status: 'WITHDRAWN',
          actor_id: candidateId,
          actor_scope: 'CANDIDATE',
          reason: reason ?? 'Withdrawn by candidate',
          visible_to_candidate: true,
        })
        .execute();
      await recordAudit(tx, {
        action: 'APPLICATION_WITHDRAWN',
        actorId: candidateId,
        detail: app.reference_code,
        traceId,
      });
    });
    return this.getCandidateApplication(candidateId, applicationId);
  }

  async addCandidateNote(candidateId: string, applicationId: string, body: string) {
    const app = await this.database
      .selectFrom('career.job_application')
      .select('id')
      .where('id', '=', applicationId)
      .where('candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (!app) throw AppError.notFound();
    const row = await this.database
      .insertInto('career.application_note')
      .values({
        application_id: applicationId,
        author_id: candidateId,
        scope: 'CANDIDATE_PRIVATE',
        body,
      })
      .returning(['id', 'body', 'created_at', 'updated_at'])
      .executeTakeFirstOrThrow();
    return { id: row.id, body: row.body, createdAt: row.created_at, updatedAt: row.updated_at };
  }

  async deleteCandidateNote(candidateId: string, applicationId: string, noteId: string) {
    const deleted = await this.database
      .deleteFrom('career.application_note')
      .where('id', '=', noteId)
      .where('application_id', '=', applicationId)
      .where('author_id', '=', candidateId)
      .where('scope', '=', 'CANDIDATE_PRIVATE')
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  async addReminder(candidateId: string, applicationId: string, remindAt: string, note: string) {
    const app = await this.database
      .selectFrom('career.job_application')
      .select('id')
      .where('id', '=', applicationId)
      .where('candidate_id', '=', candidateId)
      .executeTakeFirst();
    if (!app) throw AppError.notFound();
    const row = await this.database
      .insertInto('career.application_reminder')
      .values({
        application_id: applicationId,
        user_id: candidateId,
        remind_at: new Date(remindAt),
        note,
      })
      .returning(['id', 'remind_at', 'note', 'completed_at'])
      .executeTakeFirstOrThrow();
    return { id: row.id, remindAt: row.remind_at, note: row.note, completedAt: row.completed_at };
  }

  async toggleReminder(
    candidateId: string,
    applicationId: string,
    reminderId: string,
    done: boolean,
  ) {
    const row = await this.database
      .updateTable('career.application_reminder')
      .set({ completed_at: done ? new Date() : null })
      .where('id', '=', reminderId)
      .where('application_id', '=', applicationId)
      .where('user_id', '=', candidateId)
      .returning(['id', 'completed_at'])
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    return { id: row.id, completedAt: row.completed_at };
  }

  async updateContactRef(candidateId: string, applicationId: string, ref: string | null) {
    const row = await this.database
      .updateTable('career.job_application')
      .set({ recruiter_contact_ref: ref, updated_at: new Date() })
      .where('id', '=', applicationId)
      .where('candidate_id', '=', candidateId)
      .returning(['id', 'recruiter_contact_ref'])
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    return { id: row.id, recruiterContactRef: row.recruiter_contact_ref };
  }
}
