import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedLearnDemo } from '../src/learn/demo/seed-learn-demo.js';
import { resetDemoPeople } from '../src/identity/demo/reset-demo.js';
import { loadConfig } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

const DEMO_PW = 'DemoPassword123!';

describe('U LEARN Phase 1 end-to-end backend & security suite', () => {
  let server: TestServer;
  let learner: Visitor;
  let otherLearner: Visitor;
  let instructor: Visitor;
  let admin: Visitor;

  beforeAll(async () => {
    await clearAccounts();
    const dbName = loadConfig().DB_NAME;
    await resetDemoPeople(dbName, DEMO_PW);
    await seedLearnDemo(dbName);
    server = await startServer({ config: { DEMO_MODE: true } });

    learner = new Visitor(server);
    otherLearner = new Visitor(server);
    instructor = new Visitor(server);
    admin = new Visitor(server);

    await Promise.all([
      learner.post('/auth/login', { email: 'priya.nair@example.com', password: DEMO_PW }),
      otherLearner.post('/auth/login', { email: 'maya.torres@example.com', password: DEMO_PW }),
      instructor.post('/auth/login', {
        email: 'meera.rao.instructor@example.com',
        password: DEMO_PW,
      }),
      admin.post('/auth/login', { email: 'alex.chen.admin@example.com', password: DEMO_PW }),
    ]);
  }, 30_000);

  afterAll(async () => {
    await server?.close();
  });

  it('enforces auth and RBAC boundaries across Learner, Instructor and Admin endpoints', async () => {
    const anon = new Visitor(server);
    expect((await anon.get('/learn/courses')).status).toBe(401);
    expect((await learner.get('/learn/instructor/courses')).status).toBe(403);
    expect((await learner.get('/learn/admin/overview')).status).toBe(403);
    expect((await instructor.get('/learn/admin/publishing-requests')).status).toBe(403);
  });

  it('browses multilingual courses, enrols, gates non-preview lessons, and tracks real completion', async () => {
    const all = await learner.get('/learn/courses');
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(3); // pending course must NOT appear

    const teOnly = await learner.get('/learn/courses?language=te');
    expect(teOnly.status).toBe(200);
    expect(teOnly.body.items).toHaveLength(1);
    const teCourseId = teOnly.body.items[0].id as string;

    // Before enrolment: non-preview lesson content is withheld
    const beforeEnrol = await learner.get(`/learn/courses/${teCourseId}`);
    expect(beforeEnrol.status).toBe(200);
    const lessonsBefore = beforeEnrol.body.modules[0].lessons as {
      id: string;
      isPreview: boolean;
      contentText: string | null;
    }[];
    const locked = lessonsBefore.find((l) => !l.isPreview)!;
    expect(locked.contentText).toBeNull();

    // Enrol -> content unlocked
    const enrol = await learner.post(`/learn/courses/${teCourseId}/enrol`, {});
    expect(enrol.status).toBe(201);
    const enrolmentId = enrol.body.id as string;

    const afterEnrol = await learner.get(`/learn/courses/${teCourseId}`);
    const lessonsAfter = afterEnrol.body.modules[0].lessons as {
      id: string;
      contentText: string | null;
    }[];
    expect(lessonsAfter.every((l) => Boolean(l.contentText))).toBe(true);

    // Another learner cannot modify Priya's enrolment progress
    const cross = await otherLearner.change(
      'PUT',
      `/learn/enrolments/${enrolmentId}/lessons/${locked.id}/progress`,
      { status: 'COMPLETED' },
    );
    expect(cross.status).toBe(404);

    // Complete all lessons -> course automatically marks COMPLETED
    for (const lesson of lessonsAfter) {
      await learner.change(
        'PUT',
        `/learn/enrolments/${enrolmentId}/lessons/${lesson.id}/progress`,
        { status: 'COMPLETED' },
      );
    }
    const myEnrols = await learner.get('/learn/me/enrolments');
    const mine = (
      myEnrols.body.items as { id: string; status: string; progressPercent: number }[]
    ).find((e) => e.id === enrolmentId);
    expect(mine?.status).toBe('COMPLETED');
    expect(mine?.progressPercent).toBe(100);

    // Enrolled learner can review; non-enrolled cannot
    expect(
      (
        await otherLearner.post(`/learn/courses/${teCourseId}/reviews`, {
          rating: 5,
          comment: 'Nope',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await learner.post(`/learn/courses/${teCourseId}/reviews`, {
          rating: 5,
          comment: 'Clear SQL guide.',
        })
      ).status,
    ).toBe(201);
  });

  it('runs Creator draft -> submit -> Admin approve -> publish workflow with version snapshot', async () => {
    const created = await instructor.post('/learn/instructor/courses', {
      title: 'Deterministic Testing Workshop',
      description: 'Learn deterministic unit, integration and security testing with zero AI tools.',
      difficulty: 'INTERMEDIATE',
      languageCode: 'en',
      courseType: 'PRACTICAL',
    });
    expect(created.status).toBe(201);
    const courseId = created.body.id as string;

    // Cannot submit with empty curriculum
    expect(
      (await instructor.post(`/learn/instructor/courses/${courseId}/submit-review`, {})).status,
    ).toBe(409);

    const mod = await instructor.post(`/learn/instructor/courses/${courseId}/modules`, {
      title: 'Module 1: Core Assertions',
    });
    expect(mod.status).toBe(201);

    const lesson = await instructor.post(`/learn/instructor/modules/${mod.body.id}/lessons`, {
      title: 'Lesson 1: Behavior Assertions',
      contentText: 'Verify real HTTP status codes, constraints and authorization refusals.',
      isPreview: true,
    });
    expect(lesson.status).toBe(201);

    const submitted = await instructor.post(`/learn/instructor/courses/${courseId}/submit-review`, {
      notes: 'Ready for review',
    });
    expect(submitted.status).toBe(201);

    const reqs = await admin.get('/learn/admin/publishing-requests');
    const req = (reqs.body.items as { id: string; courseId: string }[]).find(
      (r) => r.courseId === courseId,
    )!;
    expect(req).toBeDefined();

    const approved = await admin.post(`/learn/admin/publishing-requests/${req.id}/review`, {
      decision: 'APPROVED',
      reviewNotes: 'Curriculum meets quality standards.',
    });
    expect(approved.status).toBe(201);

    // Course is now live in public catalogue
    const publicDetail = await learner.get(`/learn/courses/${courseId}`);
    expect(publicDetail.status).toBe(200);
    expect(publicDetail.body.title).toBe('Deterministic Testing Workshop');

    // Audit trail recorded LEARN_* actions
    const audit = await admin.get('/learn/admin/audit-logs');
    expect(audit.status).toBe(200);
    expect(
      audit.body.items.some((e: { action: string }) => e.action === 'LEARN_COURSE_REVIEWED'),
    ).toBe(true);
  });

  it('saves and removes bookmarked resources and reports honest integration status', async () => {
    const resources = await learner.get('/learn/resources');
    expect(resources.status).toBe(200);
    const resId = resources.body.items[0].id as string;

    const saved = await learner.post('/learn/me/saved', {
      targetType: 'RESOURCE',
      targetId: resId,
      note: 'Read this weekend',
    });
    expect(saved.status).toBe(201);

    const list = await learner.get('/learn/me/saved');
    expect(list.body.items.some((i: { targetId: string }) => i.targetId === resId)).toBe(true);

    const removed = await learner.change('DELETE', `/learn/me/saved/RESOURCE/${resId}`);
    expect(removed.status).toBe(200);

    const integrations = await learner.get('/learn/integrations');
    expect(integrations.status).toBe(200);
    const lab = (integrations.body.items as { name: string; connected: boolean }[]).find(
      (i) => i.name === 'LAB_SANDBOX',
    );
    expect(lab?.connected).toBe(false);
  });
});
