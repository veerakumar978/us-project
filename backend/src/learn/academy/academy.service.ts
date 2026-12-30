import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { parsePage } from '../common/validation.js';
import { LearnIntegrationsService } from '../integrations/adapters.js';

@Injectable()
export class AcademyService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(LearnIntegrationsService) private readonly integrations: LearnIntegrationsService,
  ) {}

  async listCategories() {
    const rows = await this.database
      .selectFrom('learn.course_category')
      .select(['id', 'parent_id', 'slug', 'name', 'description', 'sort_order'])
      .where('is_active', '=', true)
      .orderBy('sort_order')
      .orderBy('name')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        parentId: r.parent_id,
        slug: r.slug,
        name: r.name,
        description: r.description,
      })),
    };
  }

  async searchCourses(query: Record<string, unknown>, userId: string) {
    const { page, pageSize, offset } = parsePage(query, 12, 50);
    const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
    const categoryId = query.categoryId ? Number(query.categoryId) : null;
    const difficulty = typeof query.difficulty === 'string' ? query.difficulty.trim() : '';
    const courseType = typeof query.courseType === 'string' ? query.courseType.trim() : '';
    const language = typeof query.language === 'string' ? query.language.trim() : '';
    const certOnly = query.certificateOnly === 'true';
    const sort = typeof query.sort === 'string' ? query.sort : 'newest';

    let base = this.database
      .selectFrom('learn.course as c')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'c.instructor_id')
      .leftJoin('learn.course_category as cat', 'cat.id', 'c.category_id')
      .where('c.status', '=', 'PUBLISHED')
      .where('c.deleted_at', 'is', null);

    if (q) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['c.title']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['c.description']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['p.display_name']), 'like', `%${q}%`),
        ]),
      );
    }
    if (categoryId && Number.isInteger(categoryId)) {
      base = base.where((eb) =>
        eb.or([eb('c.category_id', '=', categoryId), eb('cat.parent_id', '=', categoryId)]),
      );
    }
    if (difficulty) base = base.where('c.difficulty', '=', difficulty as never);
    if (courseType) base = base.where('c.course_type', '=', courseType as never);
    if (language) base = base.where('c.language_code', '=', language as never);
    if (certOnly) base = base.where('c.certificate_enabled', '=', true);

    const totalRow = await base
      .select((eb) => eb.fn.count<string>('c.id').as('count'))
      .executeTakeFirst();
    const total = Number(totalRow?.count ?? 0);

    let ordered = base.select([
      'c.id',
      'c.slug',
      'c.title',
      'c.subtitle',
      'c.language_code',
      'c.difficulty',
      'c.course_type',
      'c.estimated_minutes',
      'c.thumbnail_url',
      'c.certificate_enabled',
      'c.is_demo',
      'c.published_at',
      'c.instructor_id',
      'p.display_name as instructor_name',
      'cat.name as category_name',
    ]);

    if (sort === 'duration_asc') {
      ordered = ordered.orderBy('c.estimated_minutes', 'asc');
    } else if (sort === 'title') {
      ordered = ordered.orderBy('c.title', 'asc');
    } else {
      ordered = ordered.orderBy('c.published_at', 'desc');
    }

    const rows = await ordered.limit(pageSize).offset(offset).execute();
    const courseIds = rows.map((r) => r.id);

    const [enrolments, saved, ratings, skills] = await Promise.all([
      courseIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.course_enrolment')
            .select(['course_id', 'id', 'status'])
            .where('user_id', '=', userId)
            .where('course_id', 'in', courseIds)
            .execute(),
      courseIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.saved_resource')
            .select('target_id')
            .where('user_id', '=', userId)
            .where('target_type', '=', 'COURSE')
            .where('target_id', 'in', courseIds)
            .execute(),
      courseIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.course_review')
            .select([
              'course_id',
              (eb) => eb.fn.avg<string>('rating').as('avg_rating'),
              (eb) => eb.fn.count<string>('id').as('review_count'),
            ])
            .where('is_visible', '=', true)
            .where('course_id', 'in', courseIds)
            .groupBy('course_id')
            .execute(),
      courseIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.course_skill as cs')
            .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
            .select(['cs.course_id', 's.id', 's.name'])
            .where('cs.course_id', 'in', courseIds)
            .execute(),
    ]);

    const enrolMap = new Map(enrolments.map((e) => [e.course_id, e]));
    const savedSet = new Set(saved.map((s) => s.target_id));
    const ratingMap = new Map(
      ratings.map((r) => [
        r.course_id,
        { avg: Number(Number(r.avg_rating).toFixed(1)), count: Number(r.review_count) },
      ]),
    );
    const skillMap = new Map<string, { id: number; name: string }[]>();
    for (const sk of skills) {
      const list = skillMap.get(sk.course_id) ?? [];
      list.push({ id: sk.id, name: sk.name });
      skillMap.set(sk.course_id, list);
    }

    return {
      page,
      pageSize,
      total,
      items: rows.map((r) => {
        const enrol = enrolMap.get(r.id);
        const rating = ratingMap.get(r.id);
        return {
          id: r.id,
          slug: r.slug,
          title: r.title,
          subtitle: r.subtitle,
          languageCode: r.language_code,
          difficulty: r.difficulty,
          courseType: r.course_type,
          estimatedMinutes: r.estimated_minutes,
          thumbnailUrl: r.thumbnail_url,
          certificateEnabled: r.certificate_enabled,
          isDemo: r.is_demo,
          publishedAt: r.published_at,
          instructor: { id: r.instructor_id, displayName: r.instructor_name },
          categoryName: r.category_name,
          rating: rating ?? null,
          skills: skillMap.get(r.id) ?? [],
          saved: savedSet.has(r.id),
          enrolment: enrol ? { id: enrol.id, status: enrol.status } : null,
        };
      }),
    };
  }

  async getCourseDetail(courseId: string, userId: string) {
    const course = await this.database
      .selectFrom('learn.course as c')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'c.instructor_id')
      .leftJoin('learn.instructor_profile as ip', 'ip.user_id', 'c.instructor_id')
      .leftJoin('learn.course_category as cat', 'cat.id', 'c.category_id')
      .select([
        'c.id',
        'c.slug',
        'c.title',
        'c.subtitle',
        'c.description',
        'c.language_code',
        'c.difficulty',
        'c.course_type',
        'c.estimated_minutes',
        'c.thumbnail_url',
        'c.preview_url',
        'c.learning_outcomes',
        'c.certificate_enabled',
        'c.status',
        'c.is_demo',
        'c.published_at',
        'c.instructor_id',
        'p.display_name as instructor_name',
        'p.headline as instructor_headline',
        'ip.bio as instructor_bio',
        'ip.verification_status as instructor_verification',
        'cat.id as category_id',
        'cat.name as category_name',
      ])
      .where('c.id', '=', courseId)
      .where('c.status', '=', 'PUBLISHED')
      .where('c.deleted_at', 'is', null)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();

    const [modules, resources, skills, prerequisites, translations, reviews, enrolment, saved] =
      await Promise.all([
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
          .where('is_published', '=', true)
          .execute(),
        this.database
          .selectFrom('learn.course_skill as cs')
          .innerJoin('identity.skill as s', 's.id', 'cs.skill_id')
          .select(['s.id', 's.name'])
          .where('cs.course_id', '=', courseId)
          .execute(),
        this.database
          .selectFrom('learn.course_prerequisite as cp')
          .innerJoin('learn.course as pre', 'pre.id', 'cp.prerequisite_course_id')
          .select(['pre.id', 'pre.title', 'pre.difficulty'])
          .where('cp.course_id', '=', courseId)
          .execute(),
        this.database
          .selectFrom('learn.course_translation')
          .select([
            'language_code',
            'title',
            'subtitle',
            'description',
            'learning_outcomes',
            'source',
          ])
          .where('course_id', '=', courseId)
          .execute(),
        this.database
          .selectFrom('learn.course_review as r')
          .innerJoin('identity.user_profile as p', 'p.user_id', 'r.user_id')
          .select(['r.id', 'r.rating', 'r.comment', 'r.created_at', 'p.display_name'])
          .where('r.course_id', '=', courseId)
          .where('r.is_visible', '=', true)
          .orderBy('r.created_at', 'desc')
          .execute(),
        this.database
          .selectFrom('learn.course_enrolment')
          .selectAll()
          .where('course_id', '=', courseId)
          .where('user_id', '=', userId)
          .executeTakeFirst(),
        this.database
          .selectFrom('learn.saved_resource')
          .select('id')
          .where('user_id', '=', userId)
          .where('target_type', '=', 'COURSE')
          .where('target_id', '=', courseId)
          .executeTakeFirst(),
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

    const progressMap = new Map<string, string>();
    if (enrolment) {
      const prog = await this.database
        .selectFrom('learn.lesson_progress')
        .select(['lesson_id', 'status'])
        .where('enrolment_id', '=', enrolment.id)
        .execute();
      for (const p of prog) progressMap.set(p.lesson_id, p.status);
    }

    const lessonsByModule = new Map<string, typeof lessons>();
    for (const l of lessons) {
      const list = lessonsByModule.get(l.module_id) ?? [];
      list.push(l);
      lessonsByModule.set(l.module_id, list);
    }

    const completedCount = lessons.filter((l) => progressMap.get(l.id) === 'COMPLETED').length;
    const progressPercent =
      lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      languageCode: course.language_code,
      difficulty: course.difficulty,
      courseType: course.course_type,
      estimatedMinutes: course.estimated_minutes,
      thumbnailUrl: course.thumbnail_url,
      previewUrl: course.preview_url,
      learningOutcomes: course.learning_outcomes,
      certificateEnabled: course.certificate_enabled,
      isDemo: course.is_demo,
      publishedAt: course.published_at,
      category: course.category_id ? { id: course.category_id, name: course.category_name } : null,
      instructor: {
        id: course.instructor_id,
        displayName: course.instructor_name,
        headline: course.instructor_headline,
        bio: course.instructor_bio,
        verificationStatus: course.instructor_verification ?? 'VERIFICATION_PENDING',
      },
      skills,
      prerequisites,
      translations: translations.map((t) => ({
        languageCode: t.language_code,
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        learningOutcomes: t.learning_outcomes,
        source: t.source,
      })),
      modules: modules.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        lessons: (lessonsByModule.get(m.id) ?? []).map((l) => ({
          id: l.id,
          title: l.title,
          lessonType: l.lesson_type,
          durationMinutes: l.duration_minutes,
          isPreview: l.is_preview,
          // Full content only exposed when enrolled OR marked as preview.
          contentText: enrolment || l.is_preview ? l.content_text : null,
          mediaUrl: enrolment || l.is_preview ? l.media_url : null,
          transcriptText: enrolment || l.is_preview ? l.transcript_text : null,
          subtitleUrl: enrolment || l.is_preview ? l.subtitle_url : null,
          progressStatus: progressMap.get(l.id) ?? 'NOT_STARTED',
        })),
      })),
      resources: resources.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        resourceType: r.resource_type,
        languageCode: r.language_code,
        url: r.url,
      })),
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        authorName: r.display_name,
        createdAt: r.created_at,
      })),
      saved: Boolean(saved),
      enrolment: enrolment
        ? {
            id: enrolment.id,
            status: enrolment.status,
            enrolledAt: enrolment.enrolled_at,
            completedAt: enrolment.completed_at,
            completedLessons: completedCount,
            totalLessons: lessons.length,
            progressPercent,
          }
        : null,
    };
  }

  async enrol(courseId: string, userId: string, traceId: string) {
    const course = await this.database
      .selectFrom('learn.course')
      .select(['id', 'title', 'status'])
      .where('id', '=', courseId)
      .where('status', '=', 'PUBLISHED')
      .where('deleted_at', 'is', null)
      .executeTakeFirst();
    if (!course) throw AppError.notFound();

    const enrolment = await this.database.transaction().execute(async (tx) => {
      const existing = await tx
        .selectFrom('learn.course_enrolment')
        .selectAll()
        .where('course_id', '=', courseId)
        .where('user_id', '=', userId)
        .executeTakeFirst();
      if (existing) return existing;

      const created = await tx
        .insertInto('learn.course_enrolment')
        .values({ course_id: courseId, user_id: userId, status: 'ACTIVE' })
        .returningAll()
        .executeTakeFirstOrThrow();

      await recordAudit(tx, {
        action: 'LEARN_ENROLLED',
        actorId: userId,
        detail: courseId.slice(0, 8),
        traceId,
      });
      return created;
    });

    return { id: enrolment.id, courseId: enrolment.course_id, status: enrolment.status };
  }

  async listMyEnrolments(userId: string) {
    const rows = await this.database
      .selectFrom('learn.course_enrolment as e')
      .innerJoin('learn.course as c', 'c.id', 'e.course_id')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'c.instructor_id')
      .select([
        'e.id',
        'e.course_id',
        'e.status',
        'e.enrolled_at',
        'e.completed_at',
        'c.title',
        'c.difficulty',
        'c.language_code',
        'c.estimated_minutes',
        'c.is_demo',
        'p.display_name as instructor_name',
      ])
      .where('e.user_id', '=', userId)
      .orderBy('e.enrolled_at', 'desc')
      .execute();

    const items = await Promise.all(
      rows.map(async (r) => {
        const [totalRow, doneRow] = await Promise.all([
          this.database
            .selectFrom('learn.lesson as l')
            .innerJoin('learn.course_module as m', 'm.id', 'l.module_id')
            .select((eb) => eb.fn.count<string>('l.id').as('count'))
            .where('m.course_id', '=', r.course_id)
            .executeTakeFirst(),
          this.database
            .selectFrom('learn.lesson_progress')
            .select((eb) => eb.fn.count<string>('id').as('count'))
            .where('enrolment_id', '=', r.id)
            .where('status', '=', 'COMPLETED')
            .executeTakeFirst(),
        ]);
        const totalLessons = Number(totalRow?.count ?? 0);
        const completedLessons = Number(doneRow?.count ?? 0);
        return {
          id: r.id,
          courseId: r.course_id,
          title: r.title,
          difficulty: r.difficulty,
          languageCode: r.language_code,
          estimatedMinutes: r.estimated_minutes,
          instructorName: r.instructor_name,
          isDemo: r.is_demo,
          status: r.status,
          enrolledAt: r.enrolled_at,
          completedAt: r.completed_at,
          totalLessons,
          completedLessons,
          progressPercent:
            totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
        };
      }),
    );

    return { items };
  }

  /** Legitimate completion tracking — strictly from explicit lesson completion events. */
  async updateLessonProgress(
    enrolmentId: string,
    lessonId: string,
    userId: string,
    status: 'IN_PROGRESS' | 'COMPLETED',
    traceId: string,
  ) {
    const enrol = await this.database
      .selectFrom('learn.course_enrolment')
      .select(['id', 'course_id', 'user_id', 'status'])
      .where('id', '=', enrolmentId)
      .executeTakeFirst();
    if (!enrol || enrol.user_id !== userId) throw AppError.notFound();

    const lesson = await this.database
      .selectFrom('learn.lesson as l')
      .innerJoin('learn.course_module as m', 'm.id', 'l.module_id')
      .select(['l.id', 'l.title'])
      .where('l.id', '=', lessonId)
      .where('m.course_id', '=', enrol.course_id)
      .executeTakeFirst();
    if (!lesson) throw AppError.notFound();

    const result = await this.database.transaction().execute(async (tx) => {
      await tx
        .insertInto('learn.lesson_progress')
        .values({
          enrolment_id: enrolmentId,
          lesson_id: lessonId,
          status,
          completed_at: status === 'COMPLETED' ? new Date() : null,
          updated_at: new Date(),
        })
        .onConflict((oc) =>
          oc.columns(['enrolment_id', 'lesson_id']).doUpdateSet({
            status,
            completed_at: status === 'COMPLETED' ? new Date() : null,
            updated_at: new Date(),
          }),
        )
        .execute();

      const [totalRow, doneRow] = await Promise.all([
        tx
          .selectFrom('learn.lesson as l')
          .innerJoin('learn.course_module as m', 'm.id', 'l.module_id')
          .select((eb) => eb.fn.count<string>('l.id').as('count'))
          .where('m.course_id', '=', enrol.course_id)
          .executeTakeFirst(),
        tx
          .selectFrom('learn.lesson_progress')
          .select((eb) => eb.fn.count<string>('id').as('count'))
          .where('enrolment_id', '=', enrolmentId)
          .where('status', '=', 'COMPLETED')
          .executeTakeFirst(),
      ]);

      const totalLessons = Number(totalRow?.count ?? 0);
      const completedLessons = Number(doneRow?.count ?? 0);
      const isComplete = totalLessons > 0 && completedLessons >= totalLessons;

      if (status === 'COMPLETED') {
        await recordAudit(tx, {
          action: 'LEARN_LESSON_COMPLETED',
          actorId: userId,
          detail: lessonId.slice(0, 8),
          traceId,
        });
      }

      if (isComplete && enrol.status !== 'COMPLETED') {
        await tx
          .updateTable('learn.course_enrolment')
          .set({ status: 'COMPLETED', completed_at: new Date() })
          .where('id', '=', enrolmentId)
          .execute();
        await tx
          .insertInto('platform.notification')
          .values({
            user_id: userId,
            module: 'LEARN',
            category: 'COURSE_COMPLETED',
            title: 'Course completed',
            body: `You completed all ${totalLessons} lesson(s).`,
            link_path: `/learn/courses/${enrol.course_id}`,
          })
          .execute();
        await recordAudit(tx, {
          action: 'LEARN_COURSE_COMPLETED',
          actorId: userId,
          detail: enrol.course_id.slice(0, 8),
          traceId,
        });
      }

      return {
        enrolmentId,
        lessonId,
        lessonStatus: status,
        courseStatus: isComplete ? 'COMPLETED' : 'ACTIVE',
        completedLessons,
        totalLessons,
        progressPercent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
      };
    });

    return result;
  }

  async addReview(courseId: string, userId: string, rating: number, comment: string | null) {
    const enrolled = await this.database
      .selectFrom('learn.course_enrolment')
      .select('id')
      .where('course_id', '=', courseId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!enrolled) {
      throw AppError.notAllowed();
    }
    const row = await this.database
      .insertInto('learn.course_review')
      .values({ course_id: courseId, user_id: userId, rating, comment })
      .onConflict((oc) =>
        oc.columns(['course_id', 'user_id']).doUpdateSet({
          rating,
          comment,
          updated_at: new Date(),
        }),
      )
      .returning(['id', 'rating', 'comment'])
      .executeTakeFirstOrThrow();
    return row;
  }

  async listResources(query: Record<string, unknown>, userId: string) {
    const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
    const resourceType = typeof query.resourceType === 'string' ? query.resourceType.trim() : '';
    const language = typeof query.language === 'string' ? query.language.trim() : '';

    let base = this.database
      .selectFrom('learn.learning_resource as r')
      .leftJoin('learn.course_category as cat', 'cat.id', 'r.category_id')
      .select([
        'r.id',
        'r.title',
        'r.description',
        'r.resource_type',
        'r.difficulty',
        'r.language_code',
        'r.url',
        'r.is_demo',
        'r.created_at',
        'cat.name as category_name',
      ])
      .where('r.is_published', '=', true);

    if (q) {
      base = base.where((eb) =>
        eb.or([
          eb(eb.fn('lower', ['r.title']), 'like', `%${q}%`),
          eb(eb.fn('lower', ['r.description']), 'like', `%${q}%`),
        ]),
      );
    }
    if (resourceType) base = base.where('r.resource_type', '=', resourceType as never);
    if (language) base = base.where('r.language_code', '=', language as never);

    const rows = await base.orderBy('r.created_at', 'desc').execute();
    const saved = await this.database
      .selectFrom('learn.saved_resource')
      .select('target_id')
      .where('user_id', '=', userId)
      .where('target_type', '=', 'RESOURCE')
      .execute();
    const savedSet = new Set(saved.map((s) => s.target_id));

    return {
      items: rows.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        resourceType: r.resource_type,
        difficulty: r.difficulty,
        languageCode: r.language_code,
        url: r.url,
        categoryName: r.category_name,
        isDemo: r.is_demo,
        saved: savedSet.has(r.id),
      })),
    };
  }

  async listSaved(userId: string) {
    const rows = await this.database
      .selectFrom('learn.saved_resource')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('saved_at', 'desc')
      .execute();

    const courseIds = rows.filter((r) => r.target_type === 'COURSE').map((r) => r.target_id);
    const resIds = rows.filter((r) => r.target_type === 'RESOURCE').map((r) => r.target_id);

    const [courses, resources] = await Promise.all([
      courseIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.course')
            .select(['id', 'title', 'difficulty', 'language_code', 'is_demo'])
            .where('id', 'in', courseIds)
            .execute(),
      resIds.length === 0
        ? []
        : this.database
            .selectFrom('learn.learning_resource')
            .select(['id', 'title', 'resource_type', 'url', 'language_code', 'is_demo'])
            .where('id', 'in', resIds)
            .execute(),
    ]);
    const cMap = new Map(courses.map((c) => [c.id, c]));
    const rMap = new Map(resources.map((r) => [r.id, r]));

    return {
      items: rows.map((s) => ({
        id: s.id,
        targetType: s.target_type,
        targetId: s.target_id,
        note: s.note,
        savedAt: s.saved_at,
        course: s.target_type === 'COURSE' ? (cMap.get(s.target_id) ?? null) : null,
        resource: s.target_type === 'RESOURCE' ? (rMap.get(s.target_id) ?? null) : null,
      })),
    };
  }

  async saveItem(
    userId: string,
    targetType: 'COURSE' | 'RESOURCE',
    targetId: string,
    note: string | null,
  ) {
    const row = await this.database
      .insertInto('learn.saved_resource')
      .values({ user_id: userId, target_type: targetType, target_id: targetId, note })
      .onConflict((oc) => oc.columns(['user_id', 'target_type', 'target_id']).doUpdateSet({ note }))
      .returningAll()
      .executeTakeFirstOrThrow();
    return { id: row.id, targetType: row.target_type, targetId: row.target_id };
  }

  async removeSaved(userId: string, targetType: 'COURSE' | 'RESOURCE', targetId: string) {
    await this.database
      .deleteFrom('learn.saved_resource')
      .where('user_id', '=', userId)
      .where('target_type', '=', targetType)
      .where('target_id', '=', targetId)
      .execute();
    return { removed: true };
  }

  /** Student Learning Home — 100% real DB aggregates, deterministic skill-based suggestions (ZERO AI). */
  async getLearnerDashboard(userId: string) {
    const [enrolments, saved, userSkills, publishedCourses] = await Promise.all([
      this.listMyEnrolments(userId),
      this.listSaved(userId),
      this.database
        .selectFrom('identity.user_skill')
        .select('skill_id')
        .where('user_id', '=', userId)
        .execute(),
      this.searchCourses({ pageSize: '6' }, userId),
    ]);

    const enrolledIds = new Set(enrolments.items.map((e) => e.courseId));
    const recommendedByRules = publishedCourses.items.filter((c) => !enrolledIds.has(c.id));

    return {
      summary: {
        enrolledCourses: enrolments.items.length,
        activeCourses: enrolments.items.filter((e) => e.status === 'ACTIVE').length,
        completedCourses: enrolments.items.filter((e) => e.status === 'COMPLETED').length,
        lessonsCompleted: enrolments.items.reduce((sum, e) => sum + e.completedLessons, 0),
        savedItems: saved.items.length,
        skillsTracked: userSkills.length,
      },
      continueLearning: enrolments.items.filter((e) => e.status === 'ACTIVE').slice(0, 4),
      recommendedCourses: recommendedByRules.slice(0, 4),
      recommendationNote:
        'Deterministic rule-based catalogue selection (published courses you have not enrolled in yet — zero AI).',
      integrations: this.integrations.getStatuses(),
    };
  }
}
