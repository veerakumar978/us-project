import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { CertifyService } from '../certify/certify.service.js';
import { slugify } from '../common/validation.js';

@Injectable()
export class PathsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CertifyService) private readonly certify: CertifyService,
  ) {}

  async listPaths(query: Record<string, unknown>, userId: string) {
    let qb = this.db
      .selectFrom('learn.learning_path as p')
      .leftJoin('learn.course_category as cat', 'cat.id', 'p.category_id')
      .select([
        'p.id',
        'p.slug',
        'p.title',
        'p.description',
        'p.path_type',
        'p.difficulty',
        'p.language_code',
        'p.learning_objectives',
        'p.estimated_hours',
        'p.completion_criteria',
        'p.is_demo',
        'cat.name as category_name',
      ])
      .where('p.status', '=', 'PUBLISHED');

    if (typeof query.difficulty === 'string' && query.difficulty.trim()) {
      qb = qb.where(
        'p.difficulty',
        '=',
        query.difficulty as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED',
      );
    }
    if (typeof query.language === 'string' && ['en', 'te', 'hi'].includes(query.language)) {
      qb = qb.where('p.language_code', '=', query.language as 'en' | 'te' | 'hi');
    }

    const [paths, stages, enrols] = await Promise.all([
      qb.orderBy('p.created_at', 'desc').execute(),
      this.db.selectFrom('learn.learning_path_stage').select(['path_id', 'id']).execute(),
      this.db
        .selectFrom('learn.learning_path_enrolment')
        .select(['path_id', 'status', 'completed_stage_ids'])
        .where('user_id', '=', userId)
        .execute(),
    ]);

    const stageCounts = new Map<string, number>();
    for (const s of stages) stageCounts.set(s.path_id, (stageCounts.get(s.path_id) ?? 0) + 1);
    const enrolMap = new Map(enrols.map((e) => [e.path_id, e]));

    return {
      items: paths.map((p) => {
        const totalStages = stageCounts.get(p.id) ?? 0;
        const enrol = enrolMap.get(p.id);
        const doneCount = enrol?.completed_stage_ids.length ?? 0;
        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          description: p.description,
          pathType: p.path_type,
          difficulty: p.difficulty,
          languageCode: p.language_code,
          categoryName: p.category_name,
          estimatedHours: p.estimated_hours,
          learningObjectives: p.learning_objectives,
          completionCriteria: p.completion_criteria,
          isDemo: p.is_demo,
          totalStages,
          enrolmentStatus: enrol?.status ?? null,
          completedStages: doneCount,
          progressPercent: totalStages > 0 ? Math.round((doneCount / totalStages) * 100) : 0,
        };
      }),
    };
  }

  async getPathDetail(pathId: string, userId: string) {
    const path = await this.db
      .selectFrom('learn.learning_path as p')
      .leftJoin('learn.course_category as cat', 'cat.id', 'p.category_id')
      .selectAll('p')
      .select(['cat.name as category_name'])
      .where('p.id', '=', pathId)
      .where('p.status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!path) throw AppError.notFound();

    const [stages, enrol] = await Promise.all([
      this.db
        .selectFrom('learn.learning_path_stage as s')
        .leftJoin('learn.course as c', 'c.id', 's.course_id')
        .leftJoin('identity.skill as sk', 'sk.id', 's.required_skill_id')
        .select([
          's.id',
          's.stage_order',
          's.title',
          's.description',
          's.stage_type',
          's.course_id',
          's.is_required',
          's.depends_on_stage_order',
          'c.title as course_title',
          'sk.name as skill_name',
        ])
        .where('s.path_id', '=', pathId)
        .orderBy('s.stage_order', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.learning_path_enrolment')
        .selectAll()
        .where('path_id', '=', pathId)
        .where('user_id', '=', userId)
        .executeTakeFirst(),
    ]);

    const completedSet = new Set(enrol?.completed_stage_ids ?? []);
    const stageByOrder = new Map(stages.map((s) => [s.stage_order, s]));

    return {
      id: path.id,
      slug: path.slug,
      title: path.title,
      description: path.description,
      pathType: path.path_type,
      difficulty: path.difficulty,
      languageCode: path.language_code,
      categoryName: path.category_name,
      estimatedHours: path.estimated_hours,
      learningObjectives: path.learning_objectives,
      completionCriteria: path.completion_criteria,
      isDemo: path.is_demo,
      enrolment: enrol
        ? {
            id: enrol.id,
            status: enrol.status,
            enrolledAt: enrol.enrolled_at,
            completedAt: enrol.completed_at,
            completedStageIds: enrol.completed_stage_ids,
          }
        : null,
      stages: stages.map((s) => {
        const depStage =
          s.depends_on_stage_order !== null ? stageByOrder.get(s.depends_on_stage_order) : null;
        const unlocked = !depStage || completedSet.has(depStage.id);
        return {
          id: s.id,
          stageOrder: s.stage_order,
          title: s.title,
          description: s.description,
          stageType: s.stage_type,
          courseId: s.course_id,
          courseTitle: s.course_title,
          skillName: s.skill_name,
          isRequired: s.is_required,
          dependsOnStageOrder: s.depends_on_stage_order,
          unlocked,
          completed: completedSet.has(s.id),
        };
      }),
    };
  }

  async enrolPath(pathId: string, userId: string, traceId: string) {
    const path = await this.db
      .selectFrom('learn.learning_path')
      .select(['id', 'title'])
      .where('id', '=', pathId)
      .where('status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!path) throw AppError.notFound();

    const row = await this.db
      .insertInto('learn.learning_path_enrolment')
      .values({ path_id: pathId, user_id: userId, status: 'ACTIVE', completed_stage_ids: [] })
      .onConflict((oc) => oc.columns(['path_id', 'user_id']).doUpdateSet({ status: 'ACTIVE' }))
      .returningAll()
      .executeTakeFirstOrThrow();

    await recordAudit(this.db, {
      actorId: userId,
      action: 'LEARN_PATH_CHANGED',
      detail: 'ENROLLED',
      traceId,
    });
    return { id: row.id, pathId, status: row.status };
  }

  async completeStage(pathId: string, stageId: string, userId: string, traceId: string) {
    const enrol = await this.db
      .selectFrom('learn.learning_path_enrolment')
      .selectAll()
      .where('path_id', '=', pathId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!enrol)
      throw new AppError(409, 'CONFLICT', 'Enrol in this learning path before completing stages.');

    const stages = await this.db
      .selectFrom('learn.learning_path_stage')
      .selectAll()
      .where('path_id', '=', pathId)
      .orderBy('stage_order', 'asc')
      .execute();

    const target = stages.find((s) => s.id === stageId);
    if (!target) throw AppError.notFound();

    const completed = new Set(enrol.completed_stage_ids);
    if (target.depends_on_stage_order !== null) {
      const dep = stages.find((s) => s.stage_order === target.depends_on_stage_order);
      if (dep && !completed.has(dep.id)) {
        throw new AppError(
          409,
          'CONFLICT',
          `Complete Stage ${dep.stage_order} ("${dep.title}") before starting this stage.`,
        );
      }
    }

    completed.add(stageId);
    const required = stages.filter((s) => s.is_required);
    const allDone = required.length > 0 && required.every((s) => completed.has(s.id));

    await this.db
      .updateTable('learn.learning_path_enrolment')
      .set({
        completed_stage_ids: [...completed],
        status: allDone ? 'COMPLETED' : 'ACTIVE',
        completed_at: allDone ? new Date() : null,
      })
      .where('id', '=', enrol.id)
      .execute();

    if (allDone) {
      const path = await this.db
        .selectFrom('learn.learning_path')
        .select(['title'])
        .where('id', '=', pathId)
        .executeTakeFirst();
      await this.certify.issueCertificate({
        userId,
        certificateType: 'PATH_COMPLETION',
        sourceId: pathId,
        title: path?.title ?? 'U LEARN Path',
        criteriaSummary: 'Completed every required stage in the structured learning path.',
        badgeSlug: 'first-path-complete',
        traceId,
      });
    }

    return {
      status: allDone ? 'COMPLETED' : 'ACTIVE',
      completedStageIds: [...completed],
      progressPercent:
        required.length > 0
          ? Math.round((required.filter((s) => completed.has(s.id)).length / required.length) * 100)
          : 0,
    };
  }

  async createPath(
    actorId: string,
    input: {
      title: string;
      description: string;
      pathType?:
        | 'BEGINNER'
        | 'INTERMEDIATE'
        | 'ADVANCED'
        | 'SKILL'
        | 'ACADEMIC'
        | 'TECHNOLOGY'
        | 'BUSINESS'
        | 'COMMUNICATION';
      difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      languageCode?: 'en' | 'te' | 'hi';
      estimatedHours?: number;
      learningObjectives?: string[];
      stages: {
        stageOrder: number;
        title: string;
        description?: string | null;
        stageType?: 'COURSE' | 'PRACTICAL' | 'PROJECT' | 'ASSESSMENT';
        courseId?: string | null;
        dependsOnStageOrder?: number | null;
      }[];
    },
    traceId: string,
  ) {
    const created = await this.db
      .insertInto('learn.learning_path')
      .values({
        created_by: actorId,
        slug: slugify(input.title),
        title: input.title,
        description: input.description,
        path_type: input.pathType ?? 'SKILL',
        difficulty: input.difficulty ?? 'BEGINNER',
        language_code: input.languageCode ?? 'en',
        estimated_hours: input.estimatedHours ?? 12,
        learning_objectives: input.learningObjectives ?? [],
        status: 'PUBLISHED',
      })
      .returning(['id', 'title', 'slug'])
      .executeTakeFirstOrThrow();

    for (const s of input.stages) {
      await this.db
        .insertInto('learn.learning_path_stage')
        .values({
          path_id: created.id,
          stage_order: s.stageOrder,
          title: s.title,
          description: s.description ?? null,
          stage_type: s.stageType ?? 'COURSE',
          course_id: s.courseId ?? null,
          depends_on_stage_order: s.dependsOnStageOrder ?? null,
          is_required: true,
        })
        .execute();
    }

    await recordAudit(this.db, {
      actorId,
      action: 'LEARN_PATH_CHANGED',
      detail: 'CREATED',
      traceId,
    });
    return created;
  }
}
