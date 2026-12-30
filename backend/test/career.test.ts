import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';
import { resetDemoPeople } from '../src/identity/demo/reset-demo.js';
import { seedCareerDemo } from '../src/career/demo/seed-career-demo.js';
import { loadConfig } from '../src/platform/index.js';

const DEMO_PW = 'DemoPassword123!';

describe('U CAREER end-to-end backend & security suite', () => {
  let server: TestServer;
  let maya: Visitor; // Candidate (FREELANCER + PROFESSIONAL)
  let priya: Visitor; // Second candidate (LEARNER + PROFESSIONAL)
  let karen: Visitor; // Recruiter owning Northlake Systems & Harborview Digital
  let daniel: Visitor; // Client/Professional (no Recruiter or Admin)
  let admin: Visitor; // Platform Administrator

  let northlakeId: string;
  let fullStackJobId: string;
  let createdAppId: string;

  beforeAll(async () => {
    await clearAccounts();
    const dbName = loadConfig().DB_NAME;
    await resetDemoPeople(dbName, DEMO_PW);
    await seedCareerDemo(dbName);
    server = await startServer({ config: { DEMO_MODE: true } });

    maya = new Visitor(server);
    priya = new Visitor(server);
    karen = new Visitor(server);
    daniel = new Visitor(server);
    admin = new Visitor(server);

    await Promise.all([
      maya.post('/auth/login', { email: 'maya.torres@example.com', password: DEMO_PW }),
      priya.post('/auth/login', { email: 'priya.nair@example.com', password: DEMO_PW }),
      karen.post('/auth/login', { email: 'karen.whitfield@example.com', password: DEMO_PW }),
      daniel.post('/auth/login', { email: 'daniel.brooks@example.com', password: DEMO_PW }),
      admin.post('/auth/login', { email: 'alex.chen.admin@example.com', password: DEMO_PW }),
    ]);

    const emps = await karen.get('/career/employers');
    expect(emps.status).toBe(200);
    const northlake = (emps.body.items as { id: string; name: string }[]).find((e) =>
      e.name.includes('Northlake'),
    );
    expect(northlake).toBeDefined();
    northlakeId = northlake!.id;

    const jobsRes = await maya.get('/career/jobs?q=Full%20Stack');
    expect(jobsRes.status).toBe(200);
    fullStackJobId = (jobsRes.body.items as { id: string }[])[0]!.id;
  }, 30_000);

  afterAll(async () => {
    await server?.close();
  });

  it('blocks unauthenticated visitors and enforces role boundaries', async () => {
    const anon = new Visitor(server);
    expect((await anon.get('/career/jobs')).status).toBe(401);
    expect((await anon.get('/career/me/dna')).status).toBe(401);
    expect((await anon.get('/career/admin/overview')).status).toBe(401);

    // Candidate & Recruiter must be blocked from Admin endpoints
    expect((await maya.get('/career/admin/overview')).status).toBe(403);
    expect((await karen.get('/career/admin/verifications/employers')).status).toBe(403);
    expect((await daniel.get('/career/admin/audit-logs')).status).toBe(403);

    // Candidate without RECRUITER role blocked from Employer endpoints
    expect((await maya.get('/career/employers')).status).toBe(403);
    expect((await maya.get(`/career/employers/${northlakeId}/analytics`)).status).toBe(403);
  });

  it('enforces cross-employer isolation when another recruiter accesses org data', async () => {
    // Promote Daniel to RECRUITER via admin, create his own company
    const grant = await admin.post(
      `/career/admin/users/${(await daniel.get('/me')).body.id}/roles`,
      { roleCode: 'RECRUITER', action: 'GRANT' },
    );
    expect(grant.status).toBe(201);

    const ownEmp = await daniel.post('/career/employers', {
      name: 'Brooks Bakery Careers',
      industry: 'Hospitality',
      city: 'Columbus',
      state: 'OH',
    });
    expect(ownEmp.status).toBe(201);
    expect(ownEmp.body.verificationStatus).toBe('VERIFICATION_PENDING');

    // Daniel must NOT access Northlake (Karen's employer)
    expect((await daniel.get(`/career/employers/${northlakeId}`)).status).toBe(403);
    expect((await daniel.get(`/career/employers/${northlakeId}/jobs`)).status).toBe(403);
    expect((await daniel.get(`/career/employers/${northlakeId}/applications`)).status).toBe(403);
    expect((await daniel.get(`/career/employers/${northlakeId}/analytics`)).status).toBe(403);
  });

  it('manages Career DNA, never auto-verifies links, and computes explainable Proof-to-Job matching', async () => {
    const skillsRef = await maya.get('/reference/skills');
    const reactSkill = (skillsRef.body.items as { id: number; name: string }[]).find(
      (s) => s.name === 'React',
    )!;
    const nodeSkill = (skillsRef.body.items as { id: number; name: string }[]).find(
      (s) => s.name === 'Node.js',
    )!;

    // Add Node.js (self-reported)
    const addNode = await maya.post('/career/me/skills', {
      skillId: nodeSkill.id,
      proficiencyLevel: 'INTERMEDIATE',
    });
    expect(addNode.status).toBe(201);
    expect(addNode.body.evidenceStatus).toBe('SELF_REPORTED');

    // Add evidence to Node.js — must become EVIDENCE_LINKED, NEVER VERIFIED
    const ev = await maya.post(`/career/me/skills/${addNode.body.id}/evidence`, {
      evidenceType: 'GITHUB_REPO',
      title: 'REST API Demo Repo',
      evidenceUrl: 'https://github.com/example-maya/rest-api',
      contributionNote: 'Built endpoints and validation.',
    });
    expect(ev.status).toBe(201);
    expect(ev.body.reviewStatus).toBe('EVIDENCE_LINKED');

    // Submit evidence for admin review
    const submitted = await maya.post(`/career/me/evidence/${ev.body.id}/submit-review`, {});
    expect(submitted.status).toBe(201);
    expect(submitted.body.reviewStatus).toBe('SUBMITTED_FOR_REVIEW');

    // Proof-to-Job explainable evaluation
    const match = await maya.get(`/career/jobs/${fullStackJobId}/match`);
    expect(match.status).toBe(200);
    expect(match.body.ruleVersion).toBe('v1-rules-explainable');
    expect(Array.isArray(match.body.requirements)).toBe(true);
    const nodeReq = (match.body.requirements as { skillId: number; supportLevel: string }[]).find(
      (r) => r.skillId === nodeSkill.id,
    );
    expect(nodeReq?.supportLevel).toBe('PARTIALLY_SUPPORTED');
    expect(reactSkill.id).toBeGreaterThan(0);

    // Admin verifies evidence -> append-only verification_review created
    const rev = await admin.post(`/career/admin/verifications/evidence/${ev.body.id}/review`, {
      newStatus: 'VERIFIED',
      notes: 'Verified repository structure for POC test.',
    });
    expect(rev.status).toBe(201);
    expect(rev.body.reviewStatus).toBe('VERIFIED');
  });

  it('runs full application workflow, prevents duplicates, and isolates private/internal notes', async () => {
    const save = await maya.post(`/career/me/saved-jobs/${fullStackJobId}`, { note: 'Great fit' });
    expect(save.status).toBe(201);

    // Submit application
    const apply = await maya.post(`/career/jobs/${fullStackJobId}/applications`, {
      coverNote: 'Excited to contribute accessible UI and Node API work.',
    });
    expect(apply.status).toBe(201);
    expect(apply.body.referenceCode).toMatch(/^UC-\d{4}-\d{5}$/);
    createdAppId = apply.body.id;

    // Duplicate application rejected
    const dup = await maya.post(`/career/jobs/${fullStackJobId}/applications`, {
      coverNote: 'Duplicate attempt',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('ALREADY_APPLIED');

    // Candidate private note
    await maya.post(`/career/me/applications/${createdAppId}/notes`, {
      body: 'CANDIDATE_SECRET_PREP_NOTE',
    });

    // Employer internal note + stage transition
    await karen.post(`/career/employers/${northlakeId}/applications/${createdAppId}/notes`, {
      body: 'EMPLOYER_SECRET_INTERNAL_NOTE',
    });
    const stageRes = await karen.post(
      `/career/employers/${northlakeId}/applications/${createdAppId}/stage`,
      { status: 'SHORTLISTED', reason: 'Strong React + Node evidence.' },
    );
    expect(stageRes.status).toBe(201);
    expect(stageRes.body.status).toBe('SHORTLISTED');

    // Candidate CANNOT see internal employer note; sees timeline + notification
    const mayaApp = await maya.get(`/career/me/applications/${createdAppId}`);
    expect(mayaApp.status).toBe(200);
    expect(JSON.stringify(mayaApp.body)).not.toContain('EMPLOYER_SECRET_INTERNAL_NOTE');
    expect(JSON.stringify(mayaApp.body)).toContain('CANDIDATE_SECRET_PREP_NOTE');

    // Employer CANNOT see candidate private note
    const empApp = await karen.get(`/career/employers/${northlakeId}/applications/${createdAppId}`);
    expect(empApp.status).toBe(200);
    expect(JSON.stringify(empApp.body)).not.toContain('CANDIDATE_SECRET_PREP_NOTE');
    expect(JSON.stringify(empApp.body)).toContain('EMPLOYER_SECRET_INTERNAL_NOTE');

    // Another candidate CANNOT access Maya's application
    expect((await priya.get(`/career/me/applications/${createdAppId}`)).status).toBe(404);
  });

  it('enforces reverse hiring privacy and handles invitations', async () => {
    const priyaId = (await priya.get('/me')).body.id as string;

    // Disable discoverability -> employer cannot invite or see candidate
    await priya.change('PUT', '/career/me/discoverability', { isDiscoverable: false });
    const blockedInvite = await karen.post(`/career/employers/${northlakeId}/invitations`, {
      candidateId: priyaId,
      message: 'Should be blocked while discoverability is off.',
    });
    expect(blockedInvite.status).toBe(403);

    // Enable discoverability with consent recorded
    const enabled = await priya.change('PUT', '/career/me/discoverability', {
      isDiscoverable: true,
    });
    expect(enabled.status).toBe(200);
    expect(enabled.body.consentRecordedAt).toBeTruthy();

    const invite = await karen.post(`/career/employers/${northlakeId}/invitations`, {
      candidateId: priyaId,
      jobId: fullStackJobId,
      message: 'We reviewed your permitted profile and would love to connect.',
    });
    expect(invite.status).toBe(201);

    const respond = await priya.post(`/career/me/invitations/${invite.body.id}/respond`, {
      decision: 'ACCEPTED',
      note: 'Happy to discuss this opportunity.',
    });
    expect(respond.status).toBe(201);
    expect(respond.body.status).toBe('ACCEPTED');
  });

  it('prevents overlapping interview scheduling and supports Career Twin & Skill Gap', async () => {
    const start = new Date(Date.now() + 86_400_000).toISOString();
    const end = new Date(Date.now() + 86_400_000 + 3_600_000).toISOString();
    const iv1 = await karen.post(`/career/employers/${northlakeId}/interviews`, {
      applicationId: createdAppId,
      title: 'Technical Screen',
      interviewMode: 'VIDEO',
      startsAt: start,
      endsAt: end,
      timezone: 'America/Chicago',
    });
    expect(iv1.status).toBe(201);

    // Overlapping interview rejected
    const iv2 = await karen.post(`/career/employers/${northlakeId}/interviews`, {
      applicationId: createdAppId,
      title: 'Overlapping Call',
      interviewMode: 'PHONE',
      startsAt: start,
      endsAt: end,
      timezone: 'America/Chicago',
    });
    expect(iv2.status).toBe(409);
    expect(iv2.body.code).toBe('SCHEDULE_CONFLICT');

    // Rules-based Career Twin & Skill Gap
    const blueprints = await maya.get('/career/role-blueprints');
    expect(blueprints.status).toBe(200);
    const fullStackBp = (blueprints.body.items as { id: string; code: string }[]).find(
      (b) => b.code === 'FULL_STACK_DEV',
    )!;
    const gap = await maya.get(`/career/me/skill-gaps?roleBlueprintId=${fullStackBp.id}`);
    expect(gap.status).toBe(200);
    expect(gap.body.engineNote).toContain('fallback catalog');

    const roadmaps = await maya.post('/career/me/roadmaps', {
      roleBlueprintId: fullStackBp.id,
      horizonMonths: 12,
    });
    expect(roadmaps.status).toBe(201);
    expect(roadmaps.body.items.length).toBeGreaterThan(0);

    // Career Home dashboard returns real live stats
    const home = await maya.get('/career/me/dashboard');
    expect(home.status).toBe(200);
    expect(home.body.applicationsSummary.total).toBe(1);
    expect(home.body.upcomingInterviews.length).toBe(1);

    // Employer analytics returns real DB aggregates
    const analytics = await karen.get(`/career/employers/${northlakeId}/analytics`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.totals.applications).toBe(1);

    // Admin audit trail captured verification review
    const audit = await admin.get('/career/admin/audit-logs');
    expect(audit.status).toBe(200);
    expect(audit.body.verificationHistory.length).toBeGreaterThan(0);
  });
});
