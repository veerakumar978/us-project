import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resetDemoPeople } from '../src/identity/demo/reset-demo.js';
import { seedLearnDemo } from '../src/learn/demo/seed-learn-demo.js';
import { loadConfig } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

const DEMO_PW = 'DemoPassword123!';

describe('U LEARN Phases 2 & 3 end-to-end backend & security suite', () => {
  let server: TestServer;
  let learner: Visitor;
  let instructor: Visitor;
  let mentor: Visitor;
  let orgAdmin: Visitor;
  let admin: Visitor;

  beforeAll(async () => {
    await clearAccounts();
    const dbName = loadConfig().DB_NAME;
    await resetDemoPeople(dbName, DEMO_PW);
    await seedLearnDemo(dbName);
    server = await startServer({ config: { DEMO_MODE: true } });

    learner = new Visitor(server);
    instructor = new Visitor(server);
    mentor = new Visitor(server);
    orgAdmin = new Visitor(server);
    admin = new Visitor(server);

    await Promise.all([
      learner.post('/auth/login', { email: 'priya.nair@example.com', password: DEMO_PW }),
      instructor.post('/auth/login', {
        email: 'meera.rao.instructor@example.com',
        password: DEMO_PW,
      }),
      mentor.post('/auth/login', { email: 'david.kim.mentor@example.com', password: DEMO_PW }),
      orgAdmin.post('/auth/login', { email: 'sarah.patel.org@example.com', password: DEMO_PW }),
      admin.post('/auth/login', { email: 'alex.chen.admin@example.com', password: DEMO_PW }),
    ]);
  }, 30_000);

  afterAll(async () => {
    await server?.close();
  });

  it('enforces Learning Path stage dependencies and issues completion certificate + badge', async () => {
    const list = await learner.get('/learn/paths');
    expect(list.status).toBe(200);
    const pathId = list.body.items[0].id as string;

    await learner.post(`/learn/paths/${pathId}/enrol`, {});
    const detail = await learner.get(`/learn/paths/${pathId}`);
    const stages = detail.body.stages as { id: string; stageOrder: number }[];
    expect(stages.length).toBe(3);

    // Skipping Stage 1 must be refused
    const skip = await learner.post(`/learn/paths/${pathId}/stages/${stages[1]!.id}/complete`, {});
    expect(skip.status).toBe(409);

    // Completing stages in order succeeds and awards certificate
    for (const s of stages) {
      const res = await learner.post(`/learn/paths/${pathId}/stages/${s.id}/complete`, {});
      expect(res.status).toBe(201);
    }

    const certs = await learner.get('/learn/me/certificates');
    expect(
      (certs.body.certificates as { certificateType: string }[]).some(
        (c) => c.certificateType === 'PATH_COMPLETION',
      ),
    ).toBe(true);
    expect(
      (certs.body.badges as { slug: string }[]).some((b) => b.slug === 'first-path-complete'),
    ).toBe(true);
  });

  it('runs Project Studio submission and human instructor approval', async () => {
    const projects = await learner.get('/learn/projects');
    const projectId = projects.body.items[0].id as string;
    await learner.post(`/learn/projects/${projectId}/enrol`, {});

    const detail = await learner.get(`/learn/projects/${projectId}`);
    const taskId = detail.body.tasks[0].id as string;
    expect(
      (await learner.change('PUT', `/learn/projects/${projectId}/tasks/${taskId}`, { done: true }))
        .status,
    ).toBe(200);

    const sub = await learner.post(`/learn/projects/${projectId}/submit`, {
      submissionType: 'FINAL',
      summary: 'Implemented semantic layout and verified keyboard focus rings across all screens.',
      repoUrl: 'https://github.com/example/study-planner',
    });
    expect(sub.status).toBe(201);

    const pending = await instructor.get('/learn/instructor/project-submissions');
    const found = (pending.body.items as { id: string }[]).find((i) => i.id === sub.body.id);
    expect(found).toBeDefined();

    const approved = await instructor.post(
      `/learn/instructor/project-submissions/${sub.body.id}/review`,
      { decision: 'APPROVED', score: 92, feedback: 'Clean semantic structure and clear README.' },
    );
    expect(approved.status).toBe(201);

    // Public showcase toggle
    const sc = await learner.change('PUT', `/learn/projects/${projectId}/showcase`, {
      isPublic: true,
    });
    expect(sc.status).toBe(200);
    const showcaseList = await learner.get('/learn/projects/showcase');
    expect(showcaseList.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it('grades objective quiz deterministically without leaking keys and supports manual review', async () => {
    const list = await learner.get('/learn/assessments');
    const items = list.body.items as { id: string; title: string }[];
    const obj = items.find((i) => i.title.includes('Semantic HTML Quiz'))!;
    const mix = items.find((i) => i.title.includes('Manual Review'))!;

    const started = await learner.post(`/learn/assessments/${obj.id}/attempts`, {});
    expect(started.status).toBe(201);
    const qs = started.body.questions as {
      id: string;
      options: { id: string; isCorrect?: boolean }[];
    }[];
    // Answer keys MUST NOT be leaked while IN_PROGRESS
    expect(qs[0]!.options[0]!.isCorrect).toBeUndefined();

    const submitted = await learner.post(`/learn/attempts/${started.body.attemptId}/submit`, {
      answers: qs.map((q) => ({ questionId: q.id, selectedOptionIds: [q.options[0]!.id] })),
    });
    expect(submitted.status).toBe(201);
    expect(submitted.body.status).toBe('GRADED');
    expect(submitted.body.result.passed).toBe(true);

    // Verify certificate anonymously via @Public() endpoint and then test admin revoke
    const certs = await learner.get('/learn/me/certificates');
    const cert = (
      certs.body.certificates as { id: string; certificateCode: string; certificateType: string }[]
    ).find((c) => c.certificateType === 'ASSESSMENT_PASS')!;
    const anon = new Visitor(server);
    const pubValid = await anon.get(`/learn/certificates/verify/${cert.certificateCode}`);
    expect(pubValid.status).toBe(200);
    expect(pubValid.body.outcome).toBe('VALID');

    const pubMissing = await anon.get('/learn/certificates/verify/UL-9999-NOPE');
    expect(pubMissing.body.outcome).toBe('NOT_FOUND');

    expect(
      (
        await admin.post(`/learn/admin/certificates/${cert.id}/revoke`, {
          reason: 'Revoked during automated verification test.',
        })
      ).status,
    ).toBe(201);
    const pubRevoked = await anon.get(`/learn/certificates/verify/${cert.certificateCode}`);
    expect(pubRevoked.body.outcome).toBe('REVOKED');

    // Mixed assessment enters human review queue
    const mStart = await learner.post(`/learn/assessments/${mix.id}/attempts`, {});
    const mQs = mStart.body.questions as {
      id: string;
      questionType: string;
      options: { id: string }[];
    }[];
    const mSub = await learner.post(`/learn/attempts/${mStart.body.attemptId}/submit`, {
      answers: mQs.map((q) =>
        q.questionType === 'MCQ'
          ? { questionId: q.id, selectedOptionIds: [q.options[0]!.id] }
          : { questionId: q.id, textAnswer: 'Prevents tampering with immutable audit records.' },
      ),
    });
    expect(mSub.body.status).toBe('PENDING_MANUAL_REVIEW');

    const queue = await instructor.get('/learn/instructor/grading-queue');
    const qItem = (
      queue.body.items as { attemptId: string; subjectiveAnswers: { answerId: string }[] }[]
    ).find((i) => i.attemptId === mStart.body.attemptId)!;
    const graded = await instructor.post(
      `/learn/instructor/attempts/${mStart.body.attemptId}/grade`,
      {
        grades: [
          {
            answerId: qItem.subjectiveAnswers[0]!.answerId,
            marksAwarded: 3,
            feedback: 'Accurate explanation.',
          },
        ],
      },
    );
    expect(graded.status).toBe(201);
    expect(graded.body.passed).toBe(true);
  });

  it('supports SM-2 Revision, Mentorship, Organisation, Career Bridge, Lab, Live & Community', async () => {
    // Revision Centre (SM-2)
    const note = await learner.post('/learn/revision/notes', {
      topic: 'PostgreSQL',
      title: 'Unique constraints',
      body: 'Use UNIQUE constraints to prevent race-condition duplicates.',
    });
    expect(note.status).toBe(201);
    const card = await learner.post('/learn/revision/cards', {
      topic: 'SQL',
      frontText: 'What ensures atomic multi-step updates?',
      backText: 'Transactions (BEGIN/COMMIT).',
    });
    const rev = await learner.post(`/learn/revision/cards/${card.body.id}/review`, { quality: 5 });
    expect(rev.status).toBe(201);
    expect(rev.body.intervalDays).toBe(1);

    // Mentorship RBAC & booking flow
    expect((await learner.get('/learn/mentor/dashboard')).status).toBe(403);
    const mentors = await learner.get('/learn/mentors');
    const slotId = mentors.body.items[0].availableSlots[0].id as string;
    const booking = await learner.post('/learn/mentors/bookings', {
      slotId,
      topic: 'Database index review',
    });
    expect(booking.status).toBe(201);
    const confirm = await mentor.post(`/learn/mentor-bookings/${booking.body.id}/respond`, {
      status: 'CONFIRMED',
      meetingLink: 'https://example.com/mentor-room',
    });
    expect(confirm.status).toBe(201);

    // Organisation RBAC & batch creation
    expect((await learner.get('/learn/org/dashboard')).status).toBe(403);
    const orgDash = await orgAdmin.get('/learn/org/dashboard');
    expect(orgDash.status).toBe(200);
    expect(orgDash.body.organisation.name).toContain('Nova5 Training Institute');
    expect(
      (await orgAdmin.post('/learn/org/departments', { name: 'Data Engineering' })).status,
    ).toBe(201);

    // Career Bridge visibility settings
    const saveBridge = await learner.change('PUT', '/learn/me/portfolio/settings', {
      shareCourses: true,
      shareProjects: true,
      shareAssessments: false,
      shareCertificates: true,
      shareBadges: true,
      publicPortfolioEnabled: false,
    });
    expect(saveBridge.status).toBe(200);

    // Lab honest sandbox handling (SQL never executed on server)
    const labs = await learner.get('/learn/lab/exercises');
    const sqlEx = (labs.body.items as { id: string; executionMode: string }[]).find(
      (e) => e.executionMode === 'CONTAINER_SANDBOX_REQUIRED',
    )!;
    const sqlSub = await learner.post(`/learn/lab/exercises/${sqlEx.id}/submissions`, {
      code: 'select 1;',
    });
    expect(sqlSub.status).toBe(201);
    expect(sqlSub.body.status).toBe('PENDING_SANDBOX');

    // Live registration
    const lives = await learner.get('/learn/live');
    const liveReg = await learner.post(`/learn/live/${lives.body.items[0].id}/register`, {});
    expect(liveReg.status).toBe(201);

    // Community discussion -> instructor reply -> report -> admin hide
    const comms = await learner.get('/learn/communities');
    const commId = comms.body.items[0].id as string;
    const disc = await learner.post(`/learn/communities/${commId}/discussions`, {
      postType: 'QUESTION',
      title: 'How to handle CSRF in fetch?',
      body: 'Always include X-CSRF-Token on state-changing requests.',
    });
    expect(disc.status).toBe(201);
    const reply = await instructor.post(`/learn/discussions/${disc.body.id}/replies`, {
      body: 'Use the shared apiRequest helper which attaches it automatically.',
    });
    expect(reply.status).toBe(201);
    const report = await learner.post('/learn/community/reports', {
      targetType: 'DISCUSSION',
      targetId: disc.body.id,
      reason: 'Testing moderation workflow end-to-end.',
    });
    expect(report.status).toBe(201);
    const mod = await admin.post(`/learn/admin/community-reports/${report.body.id}/moderate`, {
      action: 'HIDDEN',
      notes: 'Hidden by moderation test.',
    });
    expect(mod.status).toBe(201);
  });
});
