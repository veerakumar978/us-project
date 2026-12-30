import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { slugify } from '../common/validation.js';

@Injectable()
export class CreatorService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async getProfile(userId: string) {
    const row = await this.database
      .selectFrom('learn.instructor_profile')
      .selectAll()
      .where('user_id', '=', userId)
      .executeTakeFirst();
    return (
      row ?? {
        user_id: userId,
        bio: null,
        expertise_summary: null,
        qualifications: null,
        website_url: null,
        verification_status: 'VERIFICATION_PENDING',
        verified_at: null,
        verification_notes: null,
      }
    );
  }

  async updateProfile(
    userId: string,
    input: {
      bio?: string | null;
      expertiseSummary?: string | null;
      qualifications?: string | null;
      websiteUrl?: string | null;
    },
  ) {
    const existing = await this.database
      .selectFrom('learn.instructor_profile')
      .select('user_id')
      .where('user_id', '=', userId)
      .executeTakeFirst();
    const patch = {
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.expertiseSummary !== undefined
        ? { expertise_summary: input.expertiseSummary }
        : {}),
      ...(input.qualifications !== undefined ? { qualifications: input.qualifications } : {}),
      ...(input.websiteUrl !== undefined ? { website_url: input.websiteUrl } : {}),
      updated_at: new Date(),
    };
    if (!existing) {
      await this.database
        .insertInto('learn.instructor_profile')
        .values({ user_id: userId, ...patch })
        .execute();
    } else {
      await this.database
        .updateTable('learn.instructor_profile')
        .set(patch)
        .where('user_id', '=', userId)
        .execute();
    }
    return this.getProfile(userId);
  }

  async getDashboard(instructorId: string) {
    const courses = await this.database
      .selectFrom('learn.course')
      .select(['id', 'status'])
      .where('instructor_id', '=', instructorId)
      .where('deleted_at', 'is', null)
      .execute();
    const ids = courses.map((c) => c.id);

    const [enrolCount, completedCount] =
      ids.length === 0
        ? [0, 0]
        : await Promise.all([
            this.database
              .selectFrom('learn.course_enrolment')
              .select((eb) => eb.fn.count<string>('id').as('count'))
              .where('course_id', 'in', ids)
              .executeTakeFirst()
              .then((r) => Number(r?.count ?? 0)),
            this.database
              .selectFrom('learn.course_enrolment')
              .select((eb) => eb.fn.count<string>('id').as('count'))
              .where('course_id', 'in', ids)
              .where('status', '=', 'COMPLETED')
              .executeTakeFirst()
              .then((r) => Number(r?.count ?? 0)),
          ]);

    return {
      totalCourses: courses.length,
      publishedCourses: courses.filter((c) => c.status === 'PUBLISHED').length,
      pendingReview: courses.filter((c) => c.status === 'PENDING_REVIEW').length,
      draftCourses: courses.filter((c) => c.status === 'DRAFT').length,
      totalEnrolments: enrolCount,
      totalCompletions: completedCount,
    };
  }

  async listMyCourses(instructorId: string) {
    const rows = await this.database
      .selectFrom('learn.course as c')
      .leftJoin('learn.course_category as cat', 'cat.id', 'c.category_id')
      .select([
        'c.id',
        'c.title',
        'c.status',
        'c.difficulty',
        'c.language_code',
        'c.course_type',
        'c.version',
        'c.updated_at',
        'c.published_at',
        'cat.name as category_name',
      ])
      .where('c.instructor_id', '=', instructorId)
      .where('c.deleted_at', 'is', null)
      .orderBy('c.updated_at', 'desc')
      .execute();

    const ids = rows.map((r) => r.id);
    const enrolRows =
      ids.length === 0
        ? []
        : await this.database
            .selectFrom('learn.course_enrolment')
            .select(['course_id', (eb) => eb.fn.count<string>('id').as('count')])
            .where('course_id', 'in', ids)
            .groupBy('course_id')
            .execute();
    const enrolMap = new Map(enrolRows.map((e) => [e.course_id, Number(e.count)]));

    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        difficulty: r.difficulty,
        languageCode: r.language_code,
        courseType: r.course_type,
        version: r.version,
        categoryName: r.category_name,
        enrolmentCount: enrolMap.get(r.id) ?? 0,
        updatedAt: r.updated_at,
        publishedAt: r.published_at,
      })),
    };
  }

  async createCourse(
    instructorId: string,
    input: {
      categoryId?: number | null;
      title: string;
      subtitle?: string | null;
      description: string;
      languageCode?: 'en' | 'te' | 'hi';
      difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      courseType?:
        | 'VIDEO'
        | 'DOCUMENT'
        | 'TEXT'
        | 'RECORDED_CLASS'
        | 'INTERACTIVE'
        | 'EXTERNAL'
        | 'PRACTICAL'
        | 'PROJECT_BASED';
      estimatedMinutes?: number;
      previewUrl?: string | null;
      learningOutcomes?: string[];
      certificateEnabled?: boolean;
      skillIds?: number[];
    },
    traceId: string,
  ) {
    const course = await this.database.transaction().execute(async (tx) => {
      const created = await tx
        .insertInto('learn.course')
        .values({
          instructor_id: instructorId,
          category_id: input.categoryId ?? null,
          slug: slugify(input.title),
          title: input.title,
          subtitle: input.subtitle ?? null,
          description: input.description,
          language_code: input.languageCode ?? 'en',
          difficulty: input.difficulty ?? 'BEGINNER',
          course_type: input.courseType ?? 'TEXT',
          estimated_minutes: input.estimatedMinutes ?? 60,
          preview_url: input.previewUrl ?? null,
          learning_outcomes: input.learningOutcomes ?? [],
          certificate_enabled: Boolean(input.certificateEnabled),
          status: 'DRAFT',
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      if (input.skillIds && input.skillIds.length > 0) {
        await tx
          .insertInto('learn.course_skill')
          .values(input.skillIds.map((skillId) => ({ course_id: created.id, skill_id: skillId })))
          .onConflict((oc) => oc.columns(['course_id', 'skill_id']).doNothing())
          .execute();
      }

      await recordAudit(tx, {
        action: 'LEARN_COURSE_CREATED',
        actorId: instructorId,
        detail: created.id.slice(0, 8),
        traceId,
      });
      return created;
    });

    return this.getOwnedCourse(instructorId, course.id);
  }

  async getOwnedCourse(instructorId: string, courseId: string) {
    const course = await this.database
      .selectFrom('learn.course')
      .selectAll()
      .where('id', '=', courseId)
      .where('instructor_id', '=', instructorId)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();

    const [modules, resources, pubRequests, enrolStats] = await Promise.all([
      this.database
        .selectFrom('learn.course_module')
        .selectAll()
        .where('course_id', '=', courseId)
        .orderBy('sort_order')
        .execute(),
      this.database
        .selectFrom('learn.learning_resource')
        .selectAll()
        .where('course_id', '=', courseId)
        .execute(),
      this.database
        .selectFrom('learn.course_publishing_request')
        .selectAll()
        .where('course_id', '=', courseId)
        .orderBy('submitted_at', 'desc')
        .execute(),
      this.database
        .selectFrom('learn.course_enrolment')
        .select(['status', (eb) => eb.fn.count<string>('id').as('count')])
        .where('course_id', '=', courseId)
        .groupBy('status')
        .execute(),
    ]);

    const modIds = modules.map((m) => m.id);
    const lessons =
      modIds.length === 0
        ? []
        : await this.database
            .selectFrom('learn.lesson')
            .selectAll()
            .where('module_id', 'in', modIds)
            .orderBy('sort_order')
            .execute();

    const lessonsByMod = new Map<string, typeof lessons>();
    for (const l of lessons) {
      const list = lessonsByMod.get(l.module_id) ?? [];
      list.push(l);
      lessonsByMod.set(l.module_id, list);
    }

    const eMap = Object.fromEntries(enrolStats.map((r) => [r.status, Number(r.count)]));

    return {
      id: course.id,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      categoryId: course.category_id,
      languageCode: course.language_code,
      difficulty: course.difficulty,
      courseType: course.course_type,
      estimatedMinutes: course.estimated_minutes,
      previewUrl: course.preview_url,
      learningOutcomes: course.learning_outcomes,
      certificateEnabled: course.certificate_enabled,
      status: course.status,
      version: course.version,
      modules: modules.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        sortOrder: m.sort_order,
        lessons: (lessonsByMod.get(m.id) ?? []).map((l) => ({
          id: l.id,
          title: l.title,
          lessonType: l.lesson_type,
          contentText: l.content_text,
          mediaUrl: l.media_url,
          transcriptText: l.transcript_text,
          durationMinutes: l.duration_minutes,
          isPreview: l.is_preview,
          sortOrder: l.sort_order,
        })),
      })),
      resources: resources.map((r) => ({
        id: r.id,
        title: r.title,
        resourceType: r.resource_type,
        url: r.url,
      })),
      publishingRequests: pubRequests.map((pr) => ({
        id: pr.id,
        status: pr.status,
        submissionNotes: pr.submission_notes,
        reviewNotes: pr.review_notes,
        submittedAt: pr.submitted_at,
        reviewedAt: pr.reviewed_at,
      })),
      analytics: {
        totalEnrolments: Object.values(eMap).reduce((s, n) => s + n, 0),
        activeLearners: eMap.ACTIVE ?? 0,
        completedLearners: eMap.COMPLETED ?? 0,
      },
    };
  }

  async addModule(
    instructorId: string,
    courseId: string,
    input: { title: string; description?: string | null },
  ) {
    const course = await this.database
      .selectFrom('learn.course')
      .select('id')
      .where('id', '=', courseId)
      .where('instructor_id', '=', instructorId)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();

    const existing = await this.database
      .selectFrom('learn.course_module')
      .select((eb) => eb.fn.count<string>('id').as('count'))
      .where('course_id', '=', courseId)
      .executeTakeFirst();

    const row = await this.database
      .insertInto('learn.course_module')
      .values({
        course_id: courseId,
        title: input.title,
        description: input.description ?? null,
        sort_order: Number(existing?.count ?? 0) + 1,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, title: row.title, sortOrder: row.sort_order };
  }

  async addLesson(
    instructorId: string,
    moduleId: string,
    input: {
      title: string;
      lessonType?:
        'VIDEO' | 'DOCUMENT' | 'TEXT' | 'RECORDED_CLASS' | 'INTERACTIVE' | 'EXTERNAL' | 'PRACTICAL';
      contentText?: string | null;
      mediaUrl?: string | null;
      transcriptText?: string | null;
      subtitleUrl?: string | null;
      durationMinutes?: number;
      isPreview?: boolean;
    },
  ) {
    const mod = await this.database
      .selectFrom('learn.course_module as m')
      .innerJoin('learn.course as c', 'c.id', 'm.course_id')
      .select(['m.id', 'c.instructor_id'])
      .where('m.id', '=', moduleId)
      .executeTakeFirst();
    if (!mod || mod.instructor_id !== instructorId) throw AppError.notFound();

    const existing = await this.database
      .selectFrom('learn.lesson')
      .select((eb) => eb.fn.count<string>('id').as('count'))
      .where('module_id', '=', moduleId)
      .executeTakeFirst();

    const row = await this.database
      .insertInto('learn.lesson')
      .values({
        module_id: moduleId,
        title: input.title,
        lesson_type: input.lessonType ?? 'TEXT',
        content_text: input.contentText ?? null,
        media_url: input.mediaUrl ?? null,
        transcript_text: input.transcriptText ?? null,
        subtitle_url: input.subtitleUrl ?? null,
        duration_minutes: input.durationMinutes ?? 10,
        is_preview: Boolean(input.isPreview),
        sort_order: Number(existing?.count ?? 0) + 1,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, title: row.title, sortOrder: row.sort_order };
  }

  async submitForReview(
    instructorId: string,
    courseId: string,
    notes: string | null,
    traceId: string,
  ) {
    const course = await this.database
      .selectFrom('learn.course')
      .select(['id', 'status'])
      .where('id', '=', courseId)
      .where('instructor_id', '=', instructorId)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();
    if (course.status === 'PENDING_REVIEW') {
      throw new AppError(409, 'ALREADY_PENDING', 'This course is already waiting for review.');
    }

    const lessonCount = await this.database
      .selectFrom('learn.lesson as l')
      .innerJoin('learn.course_module as m', 'm.id', 'l.module_id')
      .select((eb) => eb.fn.count<string>('l.id').as('count'))
      .where('m.course_id', '=', courseId)
      .executeTakeFirst();
    if (Number(lessonCount?.count ?? 0) === 0) {
      throw new AppError(
        409,
        'EMPTY_CURRICULUM',
        'Add at least one module and lesson before submitting for review.',
      );
    }

    await this.database.transaction().execute(async (tx) => {
      await tx
        .updateTable('learn.course')
        .set({ status: 'PENDING_REVIEW', updated_at: new Date() })
        .where('id', '=', courseId)
        .execute();
      await tx
        .insertInto('learn.course_publishing_request')
        .values({
          course_id: courseId,
          submitted_by: instructorId,
          status: 'PENDING',
          submission_notes: notes,
        })
        .execute();
      await recordAudit(tx, {
        action: 'LEARN_COURSE_SUBMITTED',
        actorId: instructorId,
        detail: courseId.slice(0, 8),
        traceId,
      });
    });

    return { courseId, status: 'PENDING_REVIEW' };
  }

  async listCourseStudents(instructorId: string, courseId: string) {
    const course = await this.database
      .selectFrom('learn.course')
      .select('id')
      .where('id', '=', courseId)
      .where('instructor_id', '=', instructorId)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();

    const rows = await this.database
      .selectFrom('learn.course_enrolment as e')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'e.user_id')
      .select([
        'e.id',
        'e.user_id',
        'e.status',
        'e.enrolled_at',
        'e.completed_at',
        'p.display_name',
      ])
      .where('e.course_id', '=', courseId)
      .orderBy('e.enrolled_at', 'desc')
      .execute();
    return {
      items: rows.map((r) => ({
        enrolmentId: r.id,
        learnerId: r.user_id,
        displayName: r.display_name,
        status: r.status,
        enrolledAt: r.enrolled_at,
        completedAt: r.completed_at,
      })),
    };
  }
}
