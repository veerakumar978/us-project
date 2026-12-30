import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { CertifyService } from '../certify/certify.service.js';
import { slugify } from '../common/validation.js';

@Injectable()
export class ProjectsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CertifyService) private readonly certify: CertifyService,
  ) {}

  async listProjects(query: Record<string, unknown>, userId: string) {
    let qb = this.db
      .selectFrom('learn.project as p')
      .leftJoin('learn.course_category as cat', 'cat.id', 'p.category_id')
      .select([
        'p.id',
        'p.slug',
        'p.title',
        'p.problem_statement',
        'p.difficulty',
        'p.language_code',
        'p.required_skills',
        'p.estimated_hours',
        'p.deadline_days',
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

    const [projects, enrols] = await Promise.all([
      qb.orderBy('p.created_at', 'desc').execute(),
      this.db
        .selectFrom('learn.project_enrolment')
        .select(['project_id', 'status'])
        .where('user_id', '=', userId)
        .execute(),
    ]);

    const enrolMap = new Map(enrols.map((e) => [e.project_id, e.status]));

    return {
      items: projects.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        problemStatement: p.problem_statement,
        difficulty: p.difficulty,
        languageCode: p.language_code,
        categoryName: p.category_name,
        requiredSkills: p.required_skills,
        estimatedHours: p.estimated_hours,
        deadlineDays: p.deadline_days,
        isDemo: p.is_demo,
        myStatus: enrolMap.get(p.id) ?? null,
      })),
    };
  }

  async getProjectDetail(projectId: string, userId: string) {
    const project = await this.db
      .selectFrom('learn.project as p')
      .leftJoin('learn.course_category as cat', 'cat.id', 'p.category_id')
      .selectAll('p')
      .select(['cat.name as category_name'])
      .where('p.id', '=', projectId)
      .where('p.status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!project) throw AppError.notFound();

    const [tasks, milestones, enrol] = await Promise.all([
      this.db
        .selectFrom('learn.project_task')
        .selectAll()
        .where('project_id', '=', projectId)
        .orderBy('task_order', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.project_milestone')
        .selectAll()
        .where('project_id', '=', projectId)
        .orderBy('milestone_order', 'asc')
        .execute(),
      this.db
        .selectFrom('learn.project_enrolment')
        .selectAll()
        .where('project_id', '=', projectId)
        .where('user_id', '=', userId)
        .executeTakeFirst(),
    ]);

    const submissions = enrol
      ? await this.db
          .selectFrom('learn.project_submission')
          .selectAll()
          .where('enrolment_id', '=', enrol.id)
          .orderBy('submitted_at', 'desc')
          .execute()
      : [];

    const reviews =
      submissions.length > 0
        ? await this.db
            .selectFrom('learn.project_review as r')
            .leftJoin('identity.user_profile as p', 'p.user_id', 'r.reviewer_id')
            .select([
              'r.id',
              'r.submission_id',
              'r.reviewer_role',
              'r.decision',
              'r.score',
              'r.feedback',
              'r.reviewed_at',
              'p.display_name as reviewer_name',
            ])
            .where(
              'r.submission_id',
              'in',
              submissions.map((s) => s.id),
            )
            .orderBy('r.reviewed_at', 'desc')
            .execute()
        : [];

    const reviewsBySub = new Map<string, typeof reviews>();
    for (const r of reviews) {
      const list = reviewsBySub.get(r.submission_id) ?? [];
      list.push(r);
      reviewsBySub.set(r.submission_id, list);
    }

    return {
      id: project.id,
      title: project.title,
      problemStatement: project.problem_statement,
      description: project.description,
      difficulty: project.difficulty,
      categoryName: project.category_name,
      requiredSkills: project.required_skills,
      objectives: project.objectives,
      estimatedHours: project.estimated_hours,
      deadlineDays: project.deadline_days,
      tasks: tasks.map((t) => ({
        id: t.id,
        taskOrder: t.task_order,
        title: t.title,
        description: t.description,
      })),
      milestones: milestones.map((m) => ({
        id: m.id,
        milestoneOrder: m.milestone_order,
        title: m.title,
        deliverableNote: m.deliverable_note,
        dueDay: m.due_day,
      })),
      enrolment: enrol
        ? {
            id: enrol.id,
            status: enrol.status,
            completedTaskIds: enrol.completed_task_ids,
            isPublicShowcase: enrol.is_public_showcase,
            enrolledAt: enrol.enrolled_at,
            completedAt: enrol.completed_at,
          }
        : null,
      submissions: submissions.map((s) => ({
        id: s.id,
        milestoneId: s.milestone_id,
        submissionType: s.submission_type,
        summary: s.summary,
        repoUrl: s.repo_url,
        liveUrl: s.live_url,
        attachmentUrl: s.attachment_url,
        status: s.status,
        submittedAt: s.submitted_at,
        reviews: (reviewsBySub.get(s.id) ?? []).map((r) => ({
          id: r.id,
          reviewerName: r.reviewer_name ?? r.reviewer_role,
          reviewerRole: r.reviewer_role,
          decision: r.decision,
          score: r.score,
          feedback: r.feedback,
          reviewedAt: r.reviewed_at,
        })),
      })),
    };
  }

  async enrolProject(projectId: string, userId: string) {
    const project = await this.db
      .selectFrom('learn.project')
      .select('id')
      .where('id', '=', projectId)
      .where('status', '=', 'PUBLISHED')
      .executeTakeFirst();
    if (!project) throw AppError.notFound();

    const row = await this.db
      .insertInto('learn.project_enrolment')
      .values({ project_id: projectId, user_id: userId, status: 'IN_PROGRESS' })
      .onConflict((oc) => oc.columns(['project_id', 'user_id']).doUpdateSet({ user_id: userId }))
      .returningAll()
      .executeTakeFirstOrThrow();

    return { id: row.id, status: row.status };
  }

  async toggleTask(projectId: string, taskId: string, userId: string, done: boolean) {
    const enrol = await this.db
      .selectFrom('learn.project_enrolment')
      .selectAll()
      .where('project_id', '=', projectId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!enrol) throw AppError.notFound();

    const set = new Set(enrol.completed_task_ids);
    if (done) set.add(taskId);
    else set.delete(taskId);

    await this.db
      .updateTable('learn.project_enrolment')
      .set({ completed_task_ids: [...set] })
      .where('id', '=', enrol.id)
      .execute();

    return { completedTaskIds: [...set] };
  }

  async submitProject(
    projectId: string,
    userId: string,
    input: {
      milestoneId?: string | null;
      submissionType: 'MILESTONE' | 'FINAL';
      summary: string;
      repoUrl?: string | null;
      liveUrl?: string | null;
      attachmentUrl?: string | null;
    },
    traceId: string,
  ) {
    const enrol = await this.db
      .selectFrom('learn.project_enrolment')
      .selectAll()
      .where('project_id', '=', projectId)
      .where('user_id', '=', userId)
      .executeTakeFirst();
    if (!enrol) throw new AppError(409, 'CONFLICT', 'Enrol in this project before submitting.');

    const sub = await this.db
      .insertInto('learn.project_submission')
      .values({
        enrolment_id: enrol.id,
        milestone_id: input.milestoneId ?? null,
        submission_type: input.submissionType,
        summary: input.summary,
        repo_url: input.repoUrl ?? null,
        live_url: input.liveUrl ?? null,
        attachment_url: input.attachmentUrl ?? null,
        status: 'SUBMITTED',
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.db
      .updateTable('learn.project_enrolment')
      .set({ status: 'SUBMITTED' })
      .where('id', '=', enrol.id)
      .execute();

    await recordAudit(this.db, {
      actorId: userId,
      action: 'LEARN_PROJECT_SUBMITTED',
      detail: input.submissionType,
      traceId,
    });

    return { id: sub.id, status: sub.status };
  }

  async setShowcase(projectId: string, userId: string, isPublic: boolean) {
    const updated = await this.db
      .updateTable('learn.project_enrolment')
      .set({ is_public_showcase: isPublic })
      .where('project_id', '=', projectId)
      .where('user_id', '=', userId)
      .returning(['id', 'is_public_showcase'])
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return { isPublicShowcase: updated.is_public_showcase };
  }

  async listShowcase() {
    const rows = await this.db
      .selectFrom('learn.project_enrolment as e')
      .innerJoin('learn.project as p', 'p.id', 'e.project_id')
      .leftJoin('identity.user_profile as up', 'up.user_id', 'e.user_id')
      .select([
        'e.id',
        'e.completed_at',
        'p.id as project_id',
        'p.title as project_title',
        'p.difficulty',
        'up.display_name as learner_name',
      ])
      .where('e.is_public_showcase', '=', true)
      .where('e.status', '=', 'COMPLETED')
      .orderBy('e.completed_at', 'desc')
      .limit(30)
      .execute();
    return {
      items: rows.map((r) => ({
        enrolmentId: r.id,
        projectId: r.project_id,
        projectTitle: r.project_title,
        difficulty: r.difficulty,
        learnerName: r.learner_name ?? 'Learner',
        completedAt: r.completed_at,
      })),
    };
  }

  async listPendingSubmissions() {
    const rows = await this.db
      .selectFrom('learn.project_submission as s')
      .innerJoin('learn.project_enrolment as e', 'e.id', 's.enrolment_id')
      .innerJoin('learn.project as p', 'p.id', 'e.project_id')
      .leftJoin('identity.user_profile as up', 'up.user_id', 'e.user_id')
      .select([
        's.id',
        's.submission_type',
        's.summary',
        's.repo_url',
        's.live_url',
        's.status',
        's.submitted_at',
        'p.id as project_id',
        'p.title as project_title',
        'e.user_id as learner_id',
        'up.display_name as learner_name',
      ])
      .where('s.status', 'in', ['SUBMITTED', 'UNDER_REVIEW'])
      .orderBy('s.submitted_at', 'asc')
      .execute();

    return {
      items: rows.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        projectTitle: r.project_title,
        learnerName: r.learner_name ?? 'Learner',
        submissionType: r.submission_type,
        summary: r.summary,
        repoUrl: r.repo_url,
        liveUrl: r.live_url,
        status: r.status,
        submittedAt: r.submitted_at,
      })),
    };
  }

  async reviewSubmission(
    reviewerId: string,
    reviewerRole: 'INSTRUCTOR' | 'MENTOR' | 'ADMIN',
    submissionId: string,
    input: { decision: 'APPROVED' | 'CHANGES_REQUESTED'; score?: number | null; feedback: string },
    traceId: string,
  ) {
    const sub = await this.db
      .selectFrom('learn.project_submission as s')
      .innerJoin('learn.project_enrolment as e', 'e.id', 's.enrolment_id')
      .innerJoin('learn.project as p', 'p.id', 'e.project_id')
      .select([
        's.id',
        's.submission_type',
        'e.id as enrolment_id',
        'e.user_id as learner_id',
        'p.id as project_id',
        'p.title as project_title',
      ])
      .where('s.id', '=', submissionId)
      .executeTakeFirst();
    if (!sub) throw AppError.notFound();

    await this.db
      .insertInto('learn.project_review')
      .values({
        submission_id: submissionId,
        reviewer_id: reviewerId,
        reviewer_role: reviewerRole,
        decision: input.decision,
        score: input.score ?? null,
        feedback: input.feedback,
      })
      .execute();

    await this.db
      .updateTable('learn.project_submission')
      .set({ status: input.decision })
      .where('id', '=', submissionId)
      .execute();

    const completed = input.decision === 'APPROVED' && sub.submission_type === 'FINAL';
    await this.db
      .updateTable('learn.project_enrolment')
      .set({
        status: completed
          ? 'COMPLETED'
          : input.decision === 'APPROVED'
            ? 'IN_PROGRESS'
            : 'CHANGES_REQUESTED',
        completed_at: completed ? new Date() : null,
      })
      .where('id', '=', sub.enrolment_id)
      .execute();

    if (completed) {
      await this.certify.issueCertificate({
        userId: sub.learner_id,
        certificateType: 'PROJECT_COMPLETION',
        sourceId: sub.project_id,
        title: sub.project_title,
        criteriaSummary: `Final project submission approved via human ${reviewerRole.toLowerCase()} review.`,
        badgeSlug: 'first-project-approved',
        traceId,
      });
    }

    await recordAudit(this.db, {
      actorId: reviewerId,
      action: 'LEARN_PROJECT_REVIEWED',
      detail: input.decision,
      traceId,
    });

    await this.db
      .insertInto('platform.notification')
      .values({
        user_id: sub.learner_id,
        category: 'SYSTEM',
        title:
          input.decision === 'APPROVED'
            ? 'Project submission approved'
            : 'Project feedback requested changes',
        body: `"${sub.project_title}" was reviewed by a ${reviewerRole.toLowerCase()}.`,
        link_path: `/learn/projects/${sub.project_id}`,
      })
      .execute();

    return { submissionId, decision: input.decision, completed };
  }

  async createProject(
    creatorId: string,
    input: {
      title: string;
      problemStatement: string;
      description: string;
      difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
      requiredSkills?: string[];
      objectives?: string[];
      estimatedHours?: number;
      tasks?: { title: string; description?: string | null }[];
    },
    traceId: string,
  ) {
    const row = await this.db
      .insertInto('learn.project')
      .values({
        created_by: creatorId,
        slug: slugify(input.title),
        title: input.title,
        problem_statement: input.problemStatement,
        description: input.description,
        difficulty: input.difficulty ?? 'BEGINNER',
        required_skills: input.requiredSkills ?? [],
        objectives: input.objectives ?? [],
        estimated_hours: input.estimatedHours ?? 8,
        status: 'PUBLISHED',
      })
      .returning(['id', 'title', 'slug'])
      .executeTakeFirstOrThrow();

    let ord = 1;
    for (const t of input.tasks ?? []) {
      await this.db
        .insertInto('learn.project_task')
        .values({
          project_id: row.id,
          task_order: ord++,
          title: t.title,
          description: t.description ?? null,
        })
        .execute();
    }

    await recordAudit(this.db, {
      actorId: creatorId,
      action: 'LEARN_PROJECT_SUBMITTED',
      detail: 'PROJECT_CREATED',
      traceId,
    });
    return row;
  }
}
