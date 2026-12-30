import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

describe('U Freelancing marketplace module', () => {
  let server: TestServer;
  let database: Database;
  let freelancer: Visitor;
  let freelancerId: string;
  let client: Visitor;
  let clientId: string;
  let secondFreelancer: Visitor;
  let outsider: Visitor;
  let categoryId: number;

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
    // Ensure at least one marketplace category exists in the test database.
    const existing = await database
      .selectFrom('freelance.category')
      .select('id')
      .where('is_active', '=', true)
      .executeTakeFirst();
    if (existing) {
      categoryId = existing.id;
    } else {
      const inserted = await database
        .insertInto('freelance.category')
        .values({
          slug: 'web-development',
          name: 'Website Development',
          description: 'Websites and web apps',
          sort_order: 1,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      categoryId = inserted.id;
    }
  });

  beforeEach(async () => {
    await clearAccounts();
    freelancer = new Visitor(server);
    freelancerId = (await freelancer.join({ displayName: 'Maya Dev' })).id;
    await freelancer.post('/me/roles', { role: 'FREELANCER' });

    client = new Visitor(server);
    clientId = (await client.join({ displayName: 'Daniel Client' })).id;
    await client.post('/me/roles', { role: 'CLIENT' });

    secondFreelancer = new Visitor(server);
    await secondFreelancer.join({ displayName: 'Sam Builder' });
    await secondFreelancer.post('/me/roles', { role: 'FREELANCER' });

    outsider = new Visitor(server);
    await outsider.join({ displayName: 'Pat Outsider' });
  });

  afterAll(() => server?.close());

  it('lists categories, saves U Available profile, and filters freelancers', async () => {
    const cats = await client.get('/freelance/categories');
    expect(cats.status).toBe(200);
    expect(cats.body.items.length).toBeGreaterThan(0);

    const saved = await freelancer.change('PUT', '/freelance/profile/me', {
      availability: 'BUSY',
      hourlyRateCents: 9500,
      startingPriceCents: 50000,
      currency: 'USD',
      experienceLevel: 'SENIOR',
      preferredLanguage: 'English',
    });
    expect(saved.status).toBe(200);
    expect(saved.body.availability).toBe('BUSY');

    const busy = await client.get('/freelance/freelancers?availability=BUSY');
    expect(busy.status).toBe(200);
    expect(busy.body.items.map((f: { id: string }) => f.id)).toEqual([freelancerId]);

    // A user with only PROFESSIONAL role cannot write a freelancer profile.
    const denied = await client.change('PUT', '/freelance/profile/me', {
      availability: 'AVAILABLE',
      currency: 'USD',
      experienceLevel: 'MID',
      preferredLanguage: 'English',
    });
    expect(denied.status).toBe(403);
  });

  it('supports dual-mode account creating both a service and a project under one identity', async () => {
    await freelancer.post('/me/roles', { role: 'CLIENT' });
    const svc = await freelancer.post('/freelance/services', {
      categoryId,
      title: 'Full-Stack React App Build',
      description: 'Clean TypeScript and React delivery with full responsive styling.',
      coverTheme: 'teal',
      packages: [
        {
          tier: 'BASIC',
          name: 'Starter',
          priceCents: 45000,
          currency: 'USD',
          description: 'Landing page and core route setup.',
          deliverables: ['Responsive page', 'Source code'],
          deliveryDays: 5,
          revisions: 1,
        },
        {
          tier: 'STANDARD',
          name: 'Growth',
          priceCents: 95000,
          currency: 'USD',
          description: 'Multi-page web app with API integration.',
          deliverables: ['5 routes', 'API wiring', 'Docs'],
          deliveryDays: 10,
          revisions: 2,
        },
      ],
    });
    expect(svc.status).toBe(201);

    const proj = await freelancer.post('/freelance/projects', {
      categoryId,
      title: 'Need brand logo refresh',
      description: 'Looking for a minimalist monogram logo for our product launch.',
      budgetType: 'FIXED',
      budgetMinCents: 30000,
      currency: 'USD',
      experienceLevel: 'MID',
      workMode: 'REMOTE',
      status: 'OPEN',
    });
    expect(proj.status).toBe(201);

    // Ownership checks on service
    expect(
      (
        await secondFreelancer.change('PATCH', `/freelance/services/${svc.body.id}/status`, {
          status: 'PAUSED',
        })
      ).status,
    ).toBe(403);
    expect(
      (await secondFreelancer.change('DELETE', `/freelance/services/${svc.body.id}`)).status,
    ).toBe(403);

    // Service detail exposes packages and U Chat preview stub
    const detail = await client.get(`/freelance/services/${svc.body.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.packages).toHaveLength(2);
    expect(detail.body.chat.simulated).toBe(true);
    expect(detail.body.chat.available).toBe(false);
  });

  it('validates safe https URLs on U Proof portfolio items', async () => {
    const bad = await freelancer.post('/freelance/portfolio', {
      categoryId,
      title: 'Unsafe Portfolio',
      description: 'Attempt to add a javascript link.',
      tools: ['React'],
      liveUrl: 'javascript:alert(1)',
    });
    expect(bad.status).toBe(400);

    const good = await freelancer.post('/freelance/portfolio', {
      categoryId,
      title: 'Analytics Dashboard',
      description: 'Built responsive metrics workspace with accessible charts.',
      tools: ['React', 'TypeScript'],
      liveUrl: 'https://example.com/portfolio/analytics',
      roleLabel: 'Lead Engineer',
      durationLabel: '3 weeks',
    });
    expect(good.status).toBe(201);

    expect(
      (await secondFreelancer.change('DELETE', `/freelance/portfolio/${good.body.id}`)).status,
    ).toBe(403);
    expect((await freelancer.change('DELETE', `/freelance/portfolio/${good.body.id}`)).status).toBe(
      204,
    );
  });

  it('prevents duplicate proposals and atomically accepts one proposal into an engagement', async () => {
    const project = await client.post('/freelance/projects', {
      categoryId,
      title: 'Build Customer Onboarding Flow',
      description: 'We need a clean 3-step onboarding experience with validation and tests.',
      budgetType: 'RANGE',
      budgetMinCents: 60000,
      budgetMaxCents: 120000,
      currency: 'USD',
      experienceLevel: 'SENIOR',
      workMode: 'REMOTE',
      status: 'OPEN',
    });
    const projectId = project.body.id as string;

    // Own project proposal refused
    await client.post('/me/roles', { role: 'FREELANCER' });
    expect(
      (
        await client.post(`/freelance/projects/${projectId}/proposals`, {
          coverMessage: 'Trying to apply to my own project should fail.',
          proposedPriceCents: 80000,
          currency: 'USD',
          deliveryDays: 7,
        })
      ).status,
    ).toBe(409);

    const p1 = await freelancer.post(`/freelance/projects/${projectId}/proposals`, {
      coverMessage: 'Experienced building accessible React onboarding flows with tests.',
      proposedPriceCents: 90000,
      currency: 'USD',
      deliveryDays: 8,
    });
    expect(p1.status).toBe(201);

    // Duplicate proposal prevented
    const dup = await freelancer.post(`/freelance/projects/${projectId}/proposals`, {
      coverMessage: 'Second attempt on the same project should be blocked.',
      proposedPriceCents: 85000,
      currency: 'USD',
      deliveryDays: 7,
    });
    expect(dup.status).toBe(409);

    const p2 = await secondFreelancer.post(`/freelance/projects/${projectId}/proposals`, {
      coverMessage: 'Happy to deliver the onboarding steps within ten days.',
      proposedPriceCents: 95000,
      currency: 'USD',
      deliveryDays: 10,
    });
    expect(p2.status).toBe(201);

    // Non-owner cannot list proposals
    expect((await outsider.get(`/freelance/projects/${projectId}/proposals`)).status).toBe(403);

    // Accept p1 -> creates engagement & rejects p2
    const accepted = await client.change('PATCH', `/freelance/proposals/${p1.body.id}/status`, {
      status: 'ACCEPTED',
    });
    expect(accepted.status).toBe(200);
    expect(accepted.body.engagementId).toBeTruthy();

    const list = await client.get(`/freelance/projects/${projectId}/proposals`);
    const p2After = list.body.items.find((x: { id: string }) => x.id === p2.body.id);
    expect(p2After.status).toBe('REJECTED');

    // Outsider gets 404 on private engagement
    expect(
      (await outsider.get(`/freelance/engagements/${accepted.body.engagementId}`)).status,
    ).toBe(404);

    // Payment status is explicitly simulated
    const eng = await client.get(`/freelance/engagements/${accepted.body.engagementId}`);
    expect(eng.status).toBe(200);
    expect(eng.body.payment.status).toBe('SIMULATED_NOT_PAID');
    expect(eng.body.payment.simulated).toBe(true);
    expect(clientId).toBeTruthy();
  });

  it('handles Quick Hire, U Quote lock, U Progress deliverables, Reviews, Saved, and Reports', async () => {
    // Quick Hire flow
    const hire = await client.post('/freelance/hiring-requests', {
      freelancerId,
      requirements: 'Build a responsive landing page with contact form.',
      proposedPriceCents: 55000,
      currency: 'USD',
      deliveryDays: 6,
    });
    expect(hire.status).toBe(201);
    const hireAccepted = await freelancer.change(
      'PATCH',
      `/freelance/hiring-requests/${hire.body.id}/status`,
      { status: 'ACCEPTED' },
    );
    expect(hireAccepted.status).toBe(200);
    const engId = hireAccepted.body.engagementId as string;
    expect(engId).toBeTruthy();

    // U Quote flow + lock after acceptance
    const quote = await client.post('/freelance/quotations', {
      freelancerId,
      requestNotes: 'Need custom dashboard widget package.',
      budgetHintCents: 75000,
    });
    expect(quote.status).toBe(201);
    const sent = await freelancer.change('PATCH', `/freelance/quotations/${quote.body.id}`, {
      action: 'SEND',
      title: 'Dashboard Widget Pack',
      scope: 'Build four reusable accessible chart widgets with stories.',
      totalCents: 72000,
      currency: 'USD',
      deliveryDays: 9,
      revisions: 2,
    });
    expect(sent.status).toBe(200);
    const qAccepted = await client.change('PATCH', `/freelance/quotations/${quote.body.id}`, {
      action: 'ACCEPT',
    });
    expect(qAccepted.status).toBe(200);
    expect(qAccepted.body.engagementId).toBeTruthy();

    const locked = await freelancer.change('PATCH', `/freelance/quotations/${quote.body.id}`, {
      action: 'SEND',
      title: 'Tampered',
      scope: 'Attempted modification after client acceptance.',
      totalCents: 99000,
      deliveryDays: 9,
    });
    expect(locked.status).toBe(409);

    // Review blocked before approval/completion
    const earlyReview = await client.post(`/freelance/engagements/${engId}/reviews`, {
      commRating: 5,
      qualityRating: 5,
      deliveryRating: 5,
      profRating: 5,
      overallRating: 5,
      comment: 'Too early!',
    });
    expect(earlyReview.status).toBe(409);

    // U Progress deliverable submit -> client approve -> mark completed
    const deliv = await freelancer.post(`/freelance/engagements/${engId}/deliverables`, {
      title: 'Landing page v1',
      notes: 'Deployed preview for review.',
      externalUrl: 'https://example.com/preview-v1',
    });
    expect(deliv.status).toBe(201);
    expect(deliv.body.stage).toBe('SUBMITTED');
    const deliverableId = deliv.body.deliverables[0].id as string;

    const approved = await client.change('PATCH', `/freelance/deliverables/${deliverableId}`, {
      status: 'APPROVED',
      reviewerNote: 'Looks great!',
    });
    expect(approved.status).toBe(200);
    expect(approved.body.stage).toBe('APPROVED');

    const completed = await client.change('PATCH', `/freelance/engagements/${engId}/stage`, {
      stage: 'COMPLETED',
    });
    expect(completed.status).toBe(200);
    expect(completed.body.stage).toBe('COMPLETED');

    // Review allowed once & duplicate blocked
    const rev = await client.post(`/freelance/engagements/${engId}/reviews`, {
      commRating: 5,
      qualityRating: 5,
      deliveryRating: 4,
      profRating: 5,
      overallRating: 5,
      comment: 'Clean delivery and clear communication.',
    });
    expect(rev.status).toBe(201);
    expect(
      (
        await client.post(`/freelance/engagements/${engId}/reviews`, {
          commRating: 5,
          qualityRating: 5,
          deliveryRating: 5,
          profRating: 5,
          overallRating: 5,
        })
      ).status,
    ).toBe(409);

    // Saved toggle & report
    const savedOn = await client.post('/freelance/saved/toggle', {
      itemType: 'FREELANCER',
      targetId: freelancerId,
    });
    expect(savedOn.body.saved).toBe(true);
    const savedOff = await client.post('/freelance/saved/toggle', {
      itemType: 'FREELANCER',
      targetId: freelancerId,
    });
    expect(savedOff.body.saved).toBe(false);

    const rep = await client.post('/freelance/reports', {
      targetType: 'PROFILE',
      targetId: freelancerId,
      reason: 'OTHER',
      details: 'Automated test report check.',
    });
    expect(rep.status).toBe(201);
  });
});
