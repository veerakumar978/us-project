import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';

@Injectable()
export class LearnAdminService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async getOverview() {
    const [pendingPub, publishedCourses, enrolments, pendingInstructors, categories] =
      await Promise.all([
        this.database
          .selectFrom('learn.course_publishing_request')
          .select((eb) => eb.fn.count<string>('id').as('count'))
          .where('status', '=', 'PENDING')
          .executeTakeFirst(),
        this.database
          .selectFrom('learn.course')
          .select((eb) => eb.fn.count<string>('id').as('count'))
          .where('status', '=', 'PUBLISHED')
          .where('deleted_at', 'is', null)
          .executeTakeFirst(),
        this.database
          .selectFrom('learn.course_enrolment')
          .select((eb) => eb.fn.count<string>('id').as('count'))
          .executeTakeFirst(),
        this.database
          .selectFrom('learn.instructor_profile')
          .select((eb) => eb.fn.count<string>('user_id').as('count'))
          .where('verification_status', '=', 'VERIFICATION_PENDING')
          .executeTakeFirst(),
        this.database
          .selectFrom('learn.course_category')
          .select((eb) => eb.fn.count<string>('id').as('count'))
          .executeTakeFirst(),
      ]);

    return {
      pendingPublishingRequests: Number(pendingPub?.count ?? 0),
      publishedCourses: Number(publishedCourses?.count ?? 0),
      totalEnrolments: Number(enrolments?.count ?? 0),
      pendingInstructors: Number(pendingInstructors?.count ?? 0),
      totalCategories: Number(categories?.count ?? 0),
    };
  }

  async listPublishingRequests() {
    const rows = await this.database
      .selectFrom('learn.course_publishing_request as pr')
      .innerJoin('learn.course as c', 'c.id', 'pr.course_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'c.instructor_id')
      .select([
        'pr.id',
        'pr.course_id',
        'pr.status',
        'pr.submission_notes',
        'pr.review_notes',
        'pr.submitted_at',
        'pr.reviewed_at',
        'c.title as course_title',
        'c.difficulty',
        'c.language_code',
        'p.display_name as instructor_name',
      ])
      .orderBy('pr.submitted_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        courseId: r.course_id,
        courseTitle: r.course_title,
        difficulty: r.difficulty,
        languageCode: r.language_code,
        instructorName: r.instructor_name,
        status: r.status,
        submissionNotes: r.submission_notes,
        reviewNotes: r.review_notes,
        submittedAt: r.submitted_at,
        reviewedAt: r.reviewed_at,
      })),
    };
  }

  async reviewPublishingRequest(
    adminId: string,
    requestId: string,
    input: { decision: 'APPROVED' | 'REJECTED'; reviewNotes: string },
    traceId: string,
  ) {
    const reqRow = await this.database
      .selectFrom('learn.course_publishing_request')
      .selectAll()
      .where('id', '=', requestId)
      .executeTakeFirst();
    if (!reqRow) throw AppError.notFound();
    if (reqRow.status !== 'PENDING') {
      throw new AppError(409, 'ALREADY_REVIEWED', 'This publishing request was already reviewed.');
    }

    const course = await this.database
      .selectFrom('learn.course')
      .selectAll()
      .where('id', '=', reqRow.course_id)
      .executeTakeFirstOrThrow();

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('learn.course_publishing_request')
        .set({
          status: input.decision,
          reviewer_id: adminId,
          review_notes: input.reviewNotes,
          reviewed_at: new Date(),
        })
        .where('id', '=', requestId)
        .execute();

      if (input.decision === 'APPROVED') {
        const nextVersion = course.version + 1;
        await tx
          .updateTable('learn.course')
          .set({
            status: 'PUBLISHED',
            published_at: course.published_at ?? new Date(),
            version: nextVersion,
            updated_at: new Date(),
          })
          .where('id', '=', course.id)
          .execute();
        await tx
          .insertInto('learn.course_version')
          .values({
            course_id: course.id,
            version_number: nextVersion,
            snapshot: {
              title: course.title,
              subtitle: course.subtitle,
              difficulty: course.difficulty,
              languageCode: course.language_code,
              approvedBy: adminId,
            },
            created_by: adminId,
          })
          .execute();
      } else {
        await tx
          .updateTable('learn.course')
          .set({ status: 'REJECTED', updated_at: new Date() })
          .where('id', '=', course.id)
          .execute();
      }

      await tx
        .insertInto('platform.notification')
        .values({
          user_id: course.instructor_id,
          module: 'LEARN',
          category: 'COURSE_REVIEW',
          title: `Course ${input.decision.toLowerCase()}: ${course.title}`,
          body: input.reviewNotes.slice(0, 200),
          link_path: `/instructor/courses/${course.id}`,
        })
        .execute();

      await recordAudit(tx, {
        action: 'LEARN_COURSE_REVIEWED',
        actorId: adminId,
        detail: `${input.decision}:${course.id.slice(0, 8)}`,
        traceId,
      });
    });

    return { id: requestId, status: input.decision };
  }

  async listInstructors() {
    const rows = await this.database
      .selectFrom('learn.instructor_profile as ip')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'ip.user_id')
      .select([
        'ip.user_id',
        'ip.expertise_summary',
        'ip.qualifications',
        'ip.verification_status',
        'ip.verified_at',
        'ip.verification_notes',
        'p.display_name',
      ])
      .orderBy('ip.updated_at', 'desc')
      .execute();

    return {
      items: rows.map((r) => ({
        userId: r.user_id,
        displayName: r.display_name,
        expertiseSummary: r.expertise_summary,
        qualifications: r.qualifications,
        verificationStatus: r.verification_status,
        verifiedAt: r.verified_at,
        verificationNotes: r.verification_notes,
      })),
    };
  }

  async verifyInstructor(
    adminId: string,
    instructorUserId: string,
    input: { status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED'; notes: string },
    traceId: string,
  ) {
    const updated = await this.database.transaction().execute(async (tx) => {
      const row = await tx
        .updateTable('learn.instructor_profile')
        .set({
          verification_status: input.status,
          verified_by: adminId,
          verified_at: new Date(),
          verification_notes: input.notes,
          updated_at: new Date(),
        })
        .where('user_id', '=', instructorUserId)
        .returning(['user_id', 'verification_status'])
        .executeTakeFirst();
      if (!row) throw AppError.notFound();
      await recordAudit(tx, {
        action: 'LEARN_INSTRUCTOR_VERIFIED',
        actorId: adminId,
        detail: input.status,
        traceId,
      });
      return row;
    });
    return updated;
  }

  async createCategory(
    adminId: string,
    input: { slug: string; name: string; description?: string | null; parentId?: number | null },
    traceId: string,
  ) {
    const row = await this.database.transaction().execute(async (tx) => {
      const created = await tx
        .insertInto('learn.course_category')
        .values({
          slug: input.slug,
          name: input.name,
          description: input.description ?? null,
          parent_id: input.parentId ?? null,
        })
        .returningAll()
        .executeTakeFirstOrThrow();
      await recordAudit(tx, {
        action: 'LEARN_CATEGORY_CHANGED',
        actorId: adminId,
        detail: input.slug.slice(0, 40),
        traceId,
      });
      return created;
    });
    return row;
  }

  async listAuditLogs() {
    const rows = await this.database
      .selectFrom('platform.audit_event as ae')
      .leftJoin('identity.user_profile as p', 'p.user_id', 'ae.actor_id')
      .select(['ae.id', 'ae.occurred_at', 'ae.action', 'ae.detail', 'p.display_name as actor_name'])
      .where('ae.action', 'like', 'LEARN_%')
      .orderBy('ae.occurred_at', 'desc')
      .limit(100)
      .execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        occurredAt: r.occurred_at,
        action: r.action,
        detail: r.detail,
        actorName: r.actor_name,
      })),
    };
  }
}
