import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { recomputeSkillEvidenceStatus } from '../dna/dna.service.js';
import { createNotification } from '../notifications/notifications.service.js';

@Injectable()
export class AdminService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async submitReport(
    reporterId: string,
    input: {
      targetType: 'JOB' | 'EMPLOYER' | 'RECRUITER' | 'CANDIDATE_EVIDENCE' | 'OTHER';
      targetId: string;
      reasonCode:
        | 'MISLEADING_INFO'
        | 'SCAM_SUSPECTED'
        | 'DUPLICATE_SPAM'
        | 'HARASSMENT_ABUSE'
        | 'INAPPROPRIATE_CONTENT'
        | 'UNVERIFIED_CLAIM'
        | 'OTHER';
      description: string;
    },
  ) {
    const row = await this.database
      .insertInto('career.moderation_report')
      .values({
        reporter_id: reporterId,
        target_type: input.targetType,
        target_id: input.targetId,
        reason_code: input.reasonCode,
        description: input.description,
        status: 'OPEN',
      })
      .returning(['id', 'status', 'created_at'])
      .executeTakeFirstOrThrow();
    return { id: row.id, status: row.status, createdAt: row.created_at };
  }

  async getOverview() {
    const [pendingEmp, pendingEv, openReports, jobs, auditCount] = await Promise.all([
      this.database
        .selectFrom('career.employer')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .where('verification_status', '=', 'VERIFICATION_PENDING')
        .executeTakeFirst(),
      this.database
        .selectFrom('career.skill_evidence')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .where('review_status', '=', 'SUBMITTED_FOR_REVIEW')
        .executeTakeFirst(),
      this.database
        .selectFrom('career.moderation_report')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .where('status', 'in', ['OPEN', 'IN_REVIEW'])
        .executeTakeFirst(),
      this.database
        .selectFrom('career.job')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .executeTakeFirst(),
      this.database
        .selectFrom('platform.audit_event')
        .select((eb) => eb.fn.count<string>('id').as('count'))
        .executeTakeFirst(),
    ]);

    return {
      pendingEmployers: Number(pendingEmp?.count ?? 0),
      pendingEvidenceReviews: Number(pendingEv?.count ?? 0),
      openReports: Number(openReports?.count ?? 0),
      totalJobs: Number(jobs?.count ?? 0),
      totalAuditEvents: Number(auditCount?.count ?? 0),
    };
  }

  async listEmployersForVerification() {
    const rows = await this.database
      .selectFrom('career.employer as e')
      .leftJoin('career.employer_verification as ev', 'ev.employer_id', 'e.id')
      .select([
        'e.id',
        'e.name',
        'e.website_url',
        'e.industry',
        'e.city',
        'e.state',
        'e.verification_status',
        'e.is_demo',
        'e.created_at',
        'ev.domain_checked',
        'ev.details_reviewed',
        'ev.last_reviewed_at',
        'ev.notes',
      ])
      .orderBy('e.created_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        websiteUrl: r.website_url,
        industry: r.industry,
        city: r.city,
        state: r.state,
        verificationStatus: r.verification_status,
        isDemo: r.is_demo,
        createdAt: r.created_at,
        domainChecked: Boolean(r.domain_checked),
        detailsReviewed: Boolean(r.details_reviewed),
        lastReviewedAt: r.last_reviewed_at,
        notes: r.notes,
      })),
    };
  }

  async reviewEmployer(
    adminId: string,
    employerId: string,
    input: {
      newStatus:
        | 'VERIFICATION_PENDING'
        | 'EMPLOYER_REVIEWED'
        | 'VERIFIED'
        | 'REJECTED'
        | 'SUSPENDED'
        | 'REPORTED';
      domainChecked?: boolean;
      detailsReviewed?: boolean;
      notes: string;
    },
    traceId: string,
  ) {
    const emp = await this.database
      .selectFrom('career.employer')
      .select(['id', 'verification_status', 'created_by', 'name'])
      .where('id', '=', employerId)
      .executeTakeFirst();
    if (!emp) throw AppError.notFound();

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.employer')
        .set({ verification_status: input.newStatus, updated_at: new Date() })
        .where('id', '=', employerId)
        .execute();
      await tx
        .insertInto('career.employer_verification')
        .values({
          employer_id: employerId,
          status: input.newStatus,
          domain_checked: Boolean(input.domainChecked),
          details_reviewed: Boolean(input.detailsReviewed),
          last_reviewed_by: adminId,
          last_reviewed_at: new Date(),
          notes: input.notes,
        })
        .onConflict((oc) =>
          oc.column('employer_id').doUpdateSet({
            status: input.newStatus,
            domain_checked: Boolean(input.domainChecked),
            details_reviewed: Boolean(input.detailsReviewed),
            last_reviewed_by: adminId,
            last_reviewed_at: new Date(),
            notes: input.notes,
          }),
        )
        .execute();
      await tx
        .updateTable('career.job_verification')
        .set({ employer_identity_status: input.newStatus })
        .where(
          'job_id',
          'in',
          tx.selectFrom('career.job').select('id').where('employer_id', '=', employerId),
        )
        .execute();
      await tx
        .insertInto('career.verification_review')
        .values({
          subject_type: 'EMPLOYER',
          subject_id: employerId,
          reviewer_id: adminId,
          previous_status: emp.verification_status,
          new_status: input.newStatus,
          checklist: {
            domainChecked: Boolean(input.domainChecked),
            detailsReviewed: Boolean(input.detailsReviewed),
          },
          review_notes: input.notes,
        })
        .execute();
      await recordAudit(tx, {
        action: 'ADMIN_VERIFICATION_REVIEWED',
        actorId: adminId,
        detail: `EMP:${input.newStatus}`,
        traceId,
      });
    });

    return { id: employerId, verificationStatus: input.newStatus };
  }

  async listEvidenceForReview() {
    const rows = await this.database
      .selectFrom('career.skill_evidence as se')
      .innerJoin('career.candidate_skill as cs', 'cs.id', 'se.candidate_skill_id')
      .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'se.user_id')
      .select([
        'se.id',
        'se.title',
        'se.evidence_type',
        'se.evidence_url',
        'se.contribution_note',
        'se.review_status',
        'se.review_notes',
        'se.updated_at',
        's.name as skill_name',
        'p.display_name as candidate_name',
      ])
      .where('se.review_status', 'in', ['SUBMITTED_FOR_REVIEW', 'REVIEWED', 'VERIFIED', 'REJECTED'])
      .orderBy('se.updated_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        evidenceType: r.evidence_type,
        evidenceUrl: r.evidence_url,
        contributionNote: r.contribution_note,
        reviewStatus: r.review_status,
        reviewNotes: r.review_notes,
        updatedAt: r.updated_at,
        skillName: r.skill_name,
        candidateName: r.candidate_name,
      })),
    };
  }

  async reviewEvidence(
    adminId: string,
    evidenceId: string,
    input: { newStatus: 'REVIEWED' | 'VERIFIED' | 'REJECTED'; notes: string },
    traceId: string,
  ) {
    const ev = await this.database
      .selectFrom('career.skill_evidence')
      .select(['id', 'user_id', 'candidate_skill_id', 'title', 'review_status'])
      .where('id', '=', evidenceId)
      .executeTakeFirst();
    if (!ev) throw AppError.notFound();

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.skill_evidence')
        .set({
          review_status: input.newStatus,
          reviewed_by: adminId,
          reviewed_at: new Date(),
          review_notes: input.notes,
          updated_at: new Date(),
        })
        .where('id', '=', evidenceId)
        .execute();
      await recomputeSkillEvidenceStatus(tx, ev.candidate_skill_id);
      await tx
        .insertInto('career.verification_review')
        .values({
          subject_type: 'SKILL_EVIDENCE',
          subject_id: evidenceId,
          reviewer_id: adminId,
          previous_status: ev.review_status,
          new_status: input.newStatus,
          review_notes: input.notes,
        })
        .execute();
      await createNotification(tx, {
        userId: ev.user_id,
        category: 'EVIDENCE_REVIEW',
        title: `Evidence ${input.newStatus.toLowerCase()}: ${ev.title}`,
        body: input.notes.slice(0, 200),
        linkPath: '/jobs/career-dna',
        sourceType: 'EVIDENCE',
        sourceId: evidenceId,
      });
      await recordAudit(tx, {
        action: 'ADMIN_VERIFICATION_REVIEWED',
        actorId: adminId,
        detail: `EVID:${input.newStatus}`,
        traceId,
      });
    });

    return { id: evidenceId, reviewStatus: input.newStatus };
  }

  async listJobsForModeration() {
    const rows = await this.database
      .selectFrom('career.job as j')
      .innerJoin('career.employer as e', 'e.id', 'j.employer_id')
      .select([
        'j.id',
        'j.title',
        'j.status',
        'j.verification_status',
        'j.is_demo',
        'j.updated_at',
        'e.name as employer_name',
        'e.verification_status as employer_verification_status',
      ])
      .orderBy('j.updated_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        verificationStatus: r.verification_status,
        isDemo: r.is_demo,
        updatedAt: r.updated_at,
        employerName: r.employer_name,
        employerVerificationStatus: r.employer_verification_status,
      })),
    };
  }

  async moderateJob(
    adminId: string,
    jobId: string,
    input: {
      action: 'CONFIRM_DETAILS' | 'FLAG_REPORTED' | 'SUSPEND' | 'RESTORE';
      notes: string;
    },
    traceId: string,
  ) {
    const job = await this.database
      .selectFrom('career.job')
      .select(['id', 'status', 'verification_status'])
      .where('id', '=', jobId)
      .executeTakeFirst();
    if (!job) throw AppError.notFound();

    const nextJobStatus =
      input.action === 'SUSPEND'
        ? 'SUSPENDED'
        : input.action === 'RESTORE'
          ? 'PUBLISHED'
          : job.status;
    const nextVerifStatus =
      input.action === 'CONFIRM_DETAILS'
        ? 'DETAILS_CONFIRMED'
        : input.action === 'FLAG_REPORTED'
          ? 'REPORTED'
          : input.action === 'SUSPEND'
            ? 'SUSPENDED'
            : 'VERIFICATION_PENDING';

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('career.job')
        .set({
          status: nextJobStatus,
          verification_status: nextVerifStatus,
          updated_at: new Date(),
        })
        .where('id', '=', jobId)
        .execute();
      await tx
        .insertInto('career.job_verification')
        .values({
          job_id: jobId,
          status: nextVerifStatus,
          last_reviewed_by: adminId,
          last_reviewed_at: new Date(),
          review_notes: input.notes,
        })
        .onConflict((oc) =>
          oc.column('job_id').doUpdateSet({
            status: nextVerifStatus,
            last_reviewed_by: adminId,
            last_reviewed_at: new Date(),
            review_notes: input.notes,
          }),
        )
        .execute();
      if (nextJobStatus !== job.status) {
        await tx
          .insertInto('career.job_status_history')
          .values({
            job_id: jobId,
            previous_status: job.status,
            new_status: nextJobStatus,
            actor_id: adminId,
            reason: input.notes,
          })
          .execute();
      }
      await tx
        .insertInto('career.verification_review')
        .values({
          subject_type: 'JOB',
          subject_id: jobId,
          reviewer_id: adminId,
          previous_status: job.verification_status,
          new_status: nextVerifStatus,
          review_notes: input.notes,
        })
        .execute();
      await recordAudit(tx, {
        action: 'ADMIN_JOB_MODERATED',
        actorId: adminId,
        detail: input.action,
        traceId,
      });
    });

    return { id: jobId, status: nextJobStatus, verificationStatus: nextVerifStatus };
  }

  async listReports() {
    const rows = await this.database
      .selectFrom('career.moderation_report as r')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'r.reporter_id')
      .select([
        'r.id',
        'r.target_type',
        'r.target_id',
        'r.reason_code',
        'r.description',
        'r.status',
        'r.resolution_notes',
        'r.created_at',
        'r.resolved_at',
        'p.display_name as reporter_name',
      ])
      .orderBy('r.created_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reasonCode: r.reason_code,
        description: r.description,
        status: r.status,
        resolutionNotes: r.resolution_notes,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at,
        reporterName: r.reporter_name,
      })),
    };
  }

  async resolveReport(
    adminId: string,
    reportId: string,
    input: { status: 'IN_REVIEW' | 'ACTION_TAKEN' | 'DISMISSED'; resolutionNotes: string },
    traceId: string,
  ) {
    const row = await this.database.transaction().execute(async (tx) => {
      const updated = await tx
        .updateTable('career.moderation_report')
        .set({
          status: input.status,
          assigned_admin_id: adminId,
          resolution_notes: input.resolutionNotes,
          resolved_at: input.status === 'IN_REVIEW' ? null : new Date(),
          updated_at: new Date(),
        })
        .where('id', '=', reportId)
        .returning(['id', 'status'])
        .executeTakeFirst();
      if (!updated) throw AppError.notFound();
      await recordAudit(tx, {
        action: 'ADMIN_REPORT_RESOLVED',
        actorId: adminId,
        detail: input.status,
        traceId,
      });
      return updated;
    });
    return row;
  }

  async listUsersWithRoles() {
    const users = await this.database
      .selectFrom('identity.users as u')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .select(['u.id', 'u.email', 'u.status', 'u.is_demo', 'p.display_name'])
      .orderBy('p.display_name')
      .execute();
    const roleRows = await this.database
      .selectFrom('identity.user_role')
      .select(['user_id', 'role_code', 'source'])
      .execute();
    const byUser = new Map<string, { code: string; source: string }[]>();
    for (const r of roleRows) {
      const list = byUser.get(r.user_id) ?? [];
      list.push({ code: r.role_code, source: r.source });
      byUser.set(r.user_id, list);
    }
    return {
      items: users.map((u) => ({
        id: u.id,
        email: u.email,
        displayName: u.display_name,
        status: u.status,
        isDemo: u.is_demo,
        roles: byUser.get(u.id) ?? [],
      })),
    };
  }

  async changeUserRole(
    adminId: string,
    targetUserId: string,
    input: { roleCode: string; action: 'GRANT' | 'REVOKE' },
    traceId: string,
  ) {
    if (
      input.roleCode === 'ADMINISTRATOR' &&
      input.action === 'REVOKE' &&
      targetUserId === adminId
    ) {
      throw new AppError(
        409,
        'CANNOT_REVOKE_SELF',
        'You cannot remove your own Administrator role.',
      );
    }
    await this.database.transaction().execute(async (tx) => {
      if (input.action === 'GRANT') {
        await tx
          .insertInto('identity.user_role')
          .values({ user_id: targetUserId, role_code: input.roleCode, source: 'SELF_SERVICE' })
          .onConflict((oc) => oc.columns(['user_id', 'role_code']).doNothing())
          .execute();
        await recordAudit(tx, {
          action: 'ROLE_ADDED',
          actorId: adminId,
          detail: `ADMIN:${input.roleCode}`,
          traceId,
        });
      } else {
        await tx
          .deleteFrom('identity.user_role')
          .where('user_id', '=', targetUserId)
          .where('role_code', '=', input.roleCode)
          .execute();
        await recordAudit(tx, {
          action: 'ROLE_REVOKED',
          actorId: adminId,
          detail: `ADMIN:${input.roleCode}`,
          traceId,
        });
      }
    });
    return { updated: true };
  }

  async listAuditLogs(limit = 60) {
    const [auditEvents, verificationHistory] = await Promise.all([
      this.database
        .selectFrom('platform.audit_event as ae')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'ae.actor_id')
        .select([
          'ae.id',
          'ae.occurred_at',
          'ae.action',
          'ae.detail',
          'ae.trace_id',
          'p.display_name as actor_name',
        ])
        .orderBy('ae.occurred_at', 'desc')
        .limit(Math.min(limit, 200))
        .execute(),
      this.database
        .selectFrom('career.verification_review as vr')
        .leftJoin('identity.user_profile as p', 'p.user_id', 'vr.reviewer_id')
        .select([
          'vr.id',
          'vr.subject_type',
          'vr.subject_id',
          'vr.previous_status',
          'vr.new_status',
          'vr.checklist',
          'vr.review_notes',
          'vr.reviewed_at',
          'p.display_name as reviewer_name',
        ])
        .orderBy('vr.reviewed_at', 'desc')
        .limit(Math.min(limit, 200))
        .execute(),
    ]);
    return {
      auditEvents: auditEvents.map((e) => ({
        id: e.id,
        occurredAt: e.occurred_at,
        action: e.action,
        detail: e.detail,
        traceId: e.trace_id,
        actorName: e.actor_name,
      })),
      verificationHistory: verificationHistory.map((v) => ({
        id: v.id,
        subjectType: v.subject_type,
        subjectId: v.subject_id,
        previousStatus: v.previous_status,
        newStatus: v.new_status,
        checklist: v.checklist,
        reviewNotes: v.review_notes,
        reviewedAt: v.reviewed_at,
        reviewerName: v.reviewer_name,
      })),
    };
  }
}
