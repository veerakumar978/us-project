import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';
import { PlatformIntegrationsService } from '../integrations/adapters.js';

@Injectable()
export class IntelligenceService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PlatformIntegrationsService)
    private readonly integrations: PlatformIntegrationsService,
  ) {}

  async listRoleBlueprints() {
    const blueprints = await this.database
      .selectFrom('career.role_blueprint')
      .selectAll()
      .orderBy('category')
      .orderBy('title')
      .execute();

    const reqs =
      blueprints.length === 0
        ? []
        : await this.database
            .selectFrom('career.role_skill_requirement as r')
            .innerJoin('identity.skill as s', 's.id', 'r.skill_id')
            .select([
              'r.role_blueprint_id',
              'r.skill_id',
              's.name as skill_name',
              'r.importance',
              'r.target_level',
              'r.rationale',
            ])
            .where(
              'r.role_blueprint_id',
              'in',
              blueprints.map((b) => b.id),
            )
            .execute();

    const byRole = new Map<string, typeof reqs>();
    for (const r of reqs) {
      const list = byRole.get(r.role_blueprint_id) ?? [];
      list.push(r);
      byRole.set(r.role_blueprint_id, list);
    }

    return {
      disclaimer:
        'Illustrative role blueprints configured for the rules-based Career Twin & Simulator. Not guaranteed market predictions.',
      items: blueprints.map((b) => ({
        id: b.id,
        code: b.code,
        title: b.title,
        category: b.category,
        seniority: b.seniority,
        summary: b.summary,
        nextRoles: b.next_roles,
        suggestedProjects: b.suggested_projects,
        isIllustrative: b.is_illustrative,
        skills: (byRole.get(b.id) ?? []).map((r) => ({
          skillId: r.skill_id,
          name: r.skill_name,
          importance: r.importance,
          targetLevel: r.target_level,
          rationale: r.rationale,
        })),
      })),
    };
  }

  // --- Skill Gap -> Learning Loop ---
  async analyzeSkillGap(userId: string, opts: { roleBlueprintId?: string; jobId?: string }) {
    let targetTitle = '';
    let requiredSkills: {
      skillId: number;
      skillName: string;
      importance: string;
      rationale: string;
    }[];

    if (opts.jobId) {
      const job = await this.database
        .selectFrom('career.job')
        .select(['id', 'title'])
        .where('id', '=', opts.jobId)
        .executeTakeFirst();
      if (!job) throw AppError.notFound();
      targetTitle = job.title;
      const js = await this.database
        .selectFrom('career.job_skill as jsk')
        .innerJoin('identity.skill as s', 's.id', 'jsk.skill_id')
        .select(['jsk.skill_id', 's.name as skill_name', 'jsk.requirement_type'])
        .where('jsk.job_id', '=', opts.jobId)
        .execute();
      requiredSkills = js.map((r) => ({
        skillId: r.skill_id,
        skillName: r.skill_name,
        importance: r.requirement_type,
        rationale:
          r.requirement_type === 'REQUIRED'
            ? 'Listed as a required skill on this job.'
            : 'Listed as a preferred skill on this job.',
      }));
    } else if (opts.roleBlueprintId) {
      const rb = await this.database
        .selectFrom('career.role_blueprint')
        .select(['id', 'title'])
        .where('id', '=', opts.roleBlueprintId)
        .executeTakeFirst();
      if (!rb) throw AppError.notFound();
      targetTitle = rb.title;
      const rs = await this.database
        .selectFrom('career.role_skill_requirement as r')
        .innerJoin('identity.skill as s', 's.id', 'r.skill_id')
        .select(['r.skill_id', 's.name as skill_name', 'r.importance', 'r.rationale'])
        .where('r.role_blueprint_id', '=', opts.roleBlueprintId)
        .execute();
      requiredSkills = rs.map((r) => ({
        skillId: r.skill_id,
        skillName: r.skill_name,
        importance: r.importance,
        rationale: r.rationale,
      }));
    } else {
      throw AppError.invalid([
        { field: 'roleBlueprintId', message: 'Select a target role or job to analyze.' },
      ]);
    }

    const candSkills = await this.database
      .selectFrom('career.candidate_skill')
      .select(['skill_id', 'proficiency_level', 'evidence_status'])
      .where('user_id', '=', userId)
      .execute();
    const candMap = new Map(candSkills.map((c) => [c.skill_id, c]));

    const missingSkillIds: number[] = [];
    const items = requiredSkills.map((req) => {
      const owned = candMap.get(req.skillId);
      let status: 'STRONG_EVIDENCE' | 'NEEDS_EVIDENCE' | 'MISSING';
      if (!owned) {
        status = 'MISSING';
        missingSkillIds.push(req.skillId);
      } else if (owned.evidence_status === 'SELF_REPORTED') {
        status = 'NEEDS_EVIDENCE';
        missingSkillIds.push(req.skillId);
      } else {
        status = 'STRONG_EVIDENCE';
      }
      return {
        skillId: req.skillId,
        skillName: req.skillName,
        importance: req.importance,
        rationale: req.rationale,
        currentStatus: status,
        evidenceStatus: owned?.evidence_status ?? null,
        proficiencyLevel: owned?.proficiency_level ?? null,
      };
    });

    const resources =
      missingSkillIds.length === 0
        ? []
        : await this.integrations.listLearningResources(missingSkillIds);

    const existingRecs = await this.database
      .selectFrom('career.learning_recommendation')
      .select(['resource_id', 'status'])
      .where('user_id', '=', userId)
      .execute();
    const recStatusMap = new Map(existingRecs.map((r) => [r.resource_id, r.status]));

    const recommendations = resources.map((res) => ({
      ...res,
      trackingStatus: recStatusMap.get(res.id) ?? 'SUGGESTED',
      reason: `Recommended because "${res.skillName}" needs development or stronger evidence for ${targetTitle}.`,
    }));

    return {
      targetTitle,
      engineNote:
        'Rules-based skill gap comparison. Learning resources come from the labelled fallback catalog until U Learn is connected.',
      summary: {
        strongEvidence: items.filter((i) => i.currentStatus === 'STRONG_EVIDENCE').length,
        needsEvidence: items.filter((i) => i.currentStatus === 'NEEDS_EVIDENCE').length,
        missing: items.filter((i) => i.currentStatus === 'MISSING').length,
        total: items.length,
      },
      skills: items,
      recommendations,
    };
  }

  async trackLearningResource(
    userId: string,
    resourceId: string,
    status: 'SUGGESTED' | 'SAVED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISMISSED',
  ) {
    const resource = await this.database
      .selectFrom('career.learning_resource_catalog')
      .select(['id', 'skill_id', 'source_module'])
      .where('id', '=', resourceId)
      .executeTakeFirst();
    if (!resource) throw AppError.notFound();
    const row = await this.database
      .insertInto('career.learning_recommendation')
      .values({
        user_id: userId,
        skill_id: resource.skill_id,
        resource_id: resourceId,
        source_module: resource.source_module,
        reason: 'Tracked by candidate from Skill Gap loop.',
        status,
      })
      .onConflict((oc) =>
        oc.columns(['user_id', 'resource_id']).doUpdateSet({
          status,
          updated_at: new Date(),
        }),
      )
      .returningAll()
      .executeTakeFirstOrThrow();
    return { resourceId: row.resource_id, status: row.status };
  }

  // --- Career Twin (Rules-Based Planning Engine) ---
  async listRoadmaps(userId: string) {
    const roadmaps = await this.database
      .selectFrom('career.career_roadmap')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('created_at', 'desc')
      .execute();

    const ids = roadmaps.map((r) => r.id);
    const steps =
      ids.length === 0
        ? []
        : await this.database
            .selectFrom('career.career_roadmap_step as st')
            .leftJoin('identity.skill as s', 's.id', 'st.skill_id')
            .leftJoin('career.learning_resource_catalog as lr', 'lr.id', 'st.learning_resource_id')
            .select([
              'st.id',
              'st.roadmap_id',
              'st.step_order',
              'st.title',
              'st.description',
              'st.rationale',
              'st.step_type',
              'st.status',
              'st.completed_at',
              's.name as skill_name',
              'lr.title as resource_title',
              'lr.url as resource_url',
              'lr.is_fallback_catalog',
            ])
            .where('st.roadmap_id', 'in', ids)
            .orderBy('st.step_order', 'asc')
            .execute();

    const byRoadmap = new Map<string, typeof steps>();
    for (const s of steps) {
      const list = byRoadmap.get(s.roadmap_id) ?? [];
      list.push(s);
      byRoadmap.set(s.roadmap_id, list);
    }

    return {
      engineLabel: 'Rules-Based Career Planning Engine (POC — not AI)',
      items: roadmaps.map((r) => ({
        id: r.id,
        targetRoleTitle: r.target_role_title,
        roleBlueprintId: r.role_blueprint_id,
        horizonMonths: r.horizon_months,
        generatedBy: r.generated_by,
        status: r.status,
        notes: r.notes,
        createdAt: r.created_at,
        steps: (byRoadmap.get(r.id) ?? []).map((st) => ({
          id: st.id,
          stepOrder: st.step_order,
          title: st.title,
          description: st.description,
          rationale: st.rationale,
          stepType: st.step_type,
          status: st.status,
          completedAt: st.completed_at,
          skillName: st.skill_name,
          resource: st.resource_title
            ? {
                title: st.resource_title,
                url: st.resource_url,
                isFallbackCatalog: st.is_fallback_catalog,
              }
            : null,
        })),
      })),
    };
  }

  async generateRoadmap(
    userId: string,
    input: { roleBlueprintId: string; horizonMonths?: number; notes?: string | null },
  ) {
    const rb = await this.database
      .selectFrom('career.role_blueprint')
      .selectAll()
      .where('id', '=', input.roleBlueprintId)
      .executeTakeFirst();
    if (!rb) throw AppError.notFound();

    const gap = await this.analyzeSkillGap(userId, { roleBlueprintId: input.roleBlueprintId });
    const resourcesBySkill = new Map<number, (typeof gap.recommendations)[number]>();
    for (const rec of gap.recommendations) {
      if (rec.skillId && !resourcesBySkill.has(rec.skillId)) {
        resourcesBySkill.set(rec.skillId, rec);
      }
    }

    await this.database.transaction().execute(async (tx) => {
      const roadmap = await tx
        .insertInto('career.career_roadmap')
        .values({
          user_id: userId,
          role_blueprint_id: rb.id,
          target_role_title: rb.title,
          horizon_months: input.horizonMonths ?? 12,
          generated_by: 'RULES_ENGINE',
          status: 'ACTIVE',
          notes: input.notes ?? null,
        })
        .returning('id')
        .executeTakeFirstOrThrow();

      let order = 1;
      for (const sk of gap.skills) {
        if (sk.currentStatus === 'STRONG_EVIDENCE') continue;
        const rec = resourcesBySkill.get(sk.skillId);
        await tx
          .insertInto('career.career_roadmap_step')
          .values({
            roadmap_id: roadmap.id,
            skill_id: sk.skillId,
            learning_resource_id: rec?.id ?? null,
            step_order: order++,
            title:
              sk.currentStatus === 'MISSING'
                ? `Learn ${sk.skillName}`
                : `Add project evidence for ${sk.skillName}`,
            description:
              sk.currentStatus === 'MISSING'
                ? `Build foundational competency in ${sk.skillName} and document a small hands-on artifact.`
                : `You already list ${sk.skillName}; attach a real project link or sample in Career DNA.`,
            rationale: sk.rationale,
            step_type: sk.currentStatus === 'MISSING' ? 'LEARN' : 'ADD_EVIDENCE',
            status: 'NOT_STARTED',
          })
          .execute();
      }

      for (const proj of rb.suggested_projects) {
        await tx
          .insertInto('career.career_roadmap_step')
          .values({
            roadmap_id: roadmap.id,
            step_order: order++,
            title: `Build project: ${proj.slice(0, 120)}`,
            description: proj,
            rationale: `Practical portfolio project aligned with ${rb.title} expectations.`,
            step_type: 'BUILD_PROJECT',
            status: 'NOT_STARTED',
          })
          .execute();
      }

      await tx
        .insertInto('career.career_roadmap_step')
        .values({
          roadmap_id: roadmap.id,
          step_order: order,
          title: `Practice ${rb.title} interview questions`,
          description:
            'Use Interview Arena to practice technical, behavioural and communication prompts.',
          rationale: 'Prepares you to communicate your linked evidence clearly.',
          step_type: 'PREPARE',
          status: 'NOT_STARTED',
        })
        .execute();
    });

    return this.listRoadmaps(userId);
  }

  async updateRoadmapStep(
    userId: string,
    roadmapId: string,
    stepId: string,
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED',
  ) {
    const step = await this.database
      .selectFrom('career.career_roadmap_step as st')
      .innerJoin('career.career_roadmap as r', 'r.id', 'st.roadmap_id')
      .select(['st.id'])
      .where('st.id', '=', stepId)
      .where('st.roadmap_id', '=', roadmapId)
      .where('r.user_id', '=', userId)
      .executeTakeFirst();
    if (!step) throw AppError.notFound();

    await this.database
      .updateTable('career.career_roadmap_step')
      .set({ status, completed_at: status === 'COMPLETED' ? new Date() : null })
      .where('id', '=', stepId)
      .execute();

    return this.listRoadmaps(userId);
  }

  async deleteRoadmap(userId: string, roadmapId: string) {
    const deleted = await this.database
      .deleteFrom('career.career_roadmap')
      .where('id', '=', roadmapId)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!deleted) throw AppError.notFound();
    return { deleted: true };
  }

  // --- Interview Arena ---
  async listInterviewQuestions(
    userId: string,
    filters: { category?: string; roleBlueprintId?: string; savedOnly?: boolean },
  ) {
    let query = this.database
      .selectFrom('career.interview_question as q')
      .leftJoin('career.role_blueprint as rb', 'rb.id', 'q.role_blueprint_id')
      .leftJoin('identity.skill as s', 's.id', 'q.skill_id')
      .leftJoin('career.interview_practice_entry as pe', (join) =>
        join.onRef('pe.question_id', '=', 'q.id').on('pe.user_id', '=', userId),
      )
      .select([
        'q.id',
        'q.category',
        'q.difficulty',
        'q.prompt',
        'q.guidance_notes',
        'q.learning_url',
        'rb.title as role_title',
        's.name as skill_name',
        'pe.saved',
        'pe.self_rating',
        'pe.response_notes',
        'pe.practice_count',
        'pe.last_practiced_at',
      ])
      .orderBy('q.category')
      .orderBy('q.difficulty');

    if (filters.category) {
      query = query.where('q.category', '=', filters.category as never);
    }
    if (filters.roleBlueprintId) {
      query = query.where('q.role_blueprint_id', '=', filters.roleBlueprintId);
    }
    if (filters.savedOnly) {
      query = query.where('pe.saved', '=', true);
    }

    const rows = await query.execute();
    return {
      items: rows.map((r) => ({
        id: r.id,
        category: r.category,
        difficulty: r.difficulty,
        prompt: r.prompt,
        guidanceNotes: r.guidance_notes,
        learningUrl: r.learning_url,
        roleTitle: r.role_title,
        skillName: r.skill_name,
        saved: Boolean(r.saved),
        selfRating: r.self_rating,
        responseNotes: r.response_notes,
        practiceCount: r.practice_count ?? 0,
        lastPracticedAt: r.last_practiced_at,
      })),
    };
  }

  async savePracticeEntry(
    userId: string,
    questionId: string,
    input: {
      saved?: boolean;
      selfRating?: number | null;
      responseNotes?: string | null;
      practiced?: boolean;
    },
  ) {
    const q = await this.database
      .selectFrom('career.interview_question')
      .select('id')
      .where('id', '=', questionId)
      .executeTakeFirst();
    if (!q) throw AppError.notFound();

    const existing = await this.database
      .selectFrom('career.interview_practice_entry')
      .selectAll()
      .where('user_id', '=', userId)
      .where('question_id', '=', questionId)
      .executeTakeFirst();

    if (!existing) {
      await this.database
        .insertInto('career.interview_practice_entry')
        .values({
          user_id: userId,
          question_id: questionId,
          saved: input.saved ?? false,
          self_rating: input.selfRating ?? null,
          response_notes: input.responseNotes ?? null,
          practice_count: input.practiced ? 1 : 0,
          last_practiced_at: input.practiced ? new Date() : null,
        })
        .execute();
    } else {
      await this.database
        .updateTable('career.interview_practice_entry')
        .set({
          ...(input.saved !== undefined ? { saved: input.saved } : {}),
          ...(input.selfRating !== undefined ? { self_rating: input.selfRating } : {}),
          ...(input.responseNotes !== undefined ? { response_notes: input.responseNotes } : {}),
          ...(input.practiced
            ? {
                practice_count: existing.practice_count + 1,
                last_practiced_at: new Date(),
              }
            : {}),
          updated_at: new Date(),
        })
        .where('id', '=', existing.id)
        .execute();
    }
    return this.listInterviewQuestions(userId, {});
  }

  // --- Career Scenario Simulator ---
  async compareScenarios(userId: string, roleBlueprintIds: string[]) {
    const blueprints = await this.database
      .selectFrom('career.role_blueprint')
      .selectAll()
      .where('id', 'in', roleBlueprintIds)
      .execute();
    if (blueprints.length === 0) throw AppError.notFound();

    const comparisons = await Promise.all(
      blueprints.map(async (rb) => {
        const gap = await this.analyzeSkillGap(userId, { roleBlueprintId: rb.id });
        return {
          roleBlueprintId: rb.id,
          code: rb.code,
          title: rb.title,
          category: rb.category,
          seniority: rb.seniority,
          summary: rb.summary,
          nextRoles: rb.next_roles,
          suggestedProjects: rb.suggested_projects,
          isIllustrative: rb.is_illustrative,
          skillSummary: gap.summary,
          matchedSkills: gap.skills.filter((s) => s.currentStatus === 'STRONG_EVIDENCE'),
          skillsNeedingEvidence: gap.skills.filter((s) => s.currentStatus === 'NEEDS_EVIDENCE'),
          skillsToDevelop: gap.skills.filter((s) => s.currentStatus === 'MISSING'),
          learningResources: gap.recommendations.slice(0, 3),
        };
      }),
    );

    return {
      disclaimer:
        'Illustrative guidance only. No guaranteed salaries or employment outcomes are predicted.',
      items: comparisons,
    };
  }

  async saveScenario(
    userId: string,
    input: { title: string; notes?: string | null; roleBlueprintIds: string[] },
  ) {
    const comparison = await this.compareScenarios(userId, input.roleBlueprintIds);
    const scenario = await this.database.transaction().execute(async (tx) => {
      const sc = await tx
        .insertInto('career.career_scenario')
        .values({ user_id: userId, title: input.title, notes: input.notes ?? null })
        .returningAll()
        .executeTakeFirstOrThrow();
      for (const item of comparison.items) {
        await tx
          .insertInto('career.career_scenario_comparison')
          .values({
            scenario_id: sc.id,
            role_blueprint_id: item.roleBlueprintId,
            skill_overlap_summary: item.skillSummary,
          })
          .execute();
      }
      return sc;
    });
    return { id: scenario.id, title: scenario.title, createdAt: scenario.created_at, comparison };
  }

  async listSavedScenarios(userId: string) {
    const scenarios = await this.database
      .selectFrom('career.career_scenario')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('created_at', 'desc')
      .execute();
    const ids = scenarios.map((s) => s.id);
    const comps =
      ids.length === 0
        ? []
        : await this.database
            .selectFrom('career.career_scenario_comparison as c')
            .innerJoin('career.role_blueprint as rb', 'rb.id', 'c.role_blueprint_id')
            .select(['c.scenario_id', 'c.role_blueprint_id', 'rb.title', 'c.skill_overlap_summary'])
            .where('c.scenario_id', 'in', ids)
            .execute();
    const bySc = new Map<string, typeof comps>();
    for (const c of comps) {
      const list = bySc.get(c.scenario_id) ?? [];
      list.push(c);
      bySc.set(c.scenario_id, list);
    }
    return {
      items: scenarios.map((s) => ({
        id: s.id,
        title: s.title,
        notes: s.notes,
        createdAt: s.created_at,
        roles: (bySc.get(s.id) ?? []).map((c) => ({
          roleBlueprintId: c.role_blueprint_id,
          title: c.title,
          summary: c.skill_overlap_summary,
        })),
      })),
    };
  }
}
