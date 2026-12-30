import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

describe('profiles', () => {
  let server: TestServer;
  let database: Database;
  let ana: Visitor;
  let anaId: string;
  let skills: { id: number; name: string }[];

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
  });
  beforeEach(async () => {
    await clearAccounts();
    ana = new Visitor(server);
    anaId = (await ana.join({ displayName: 'Ana Lee' })).id;
    skills = (await ana.get('/reference/skills')).body.items;
  });
  afterAll(() => server?.close());

  const change = (body: object) => ana.change('PATCH', '/me/profile', body);

  it('saves details, skills and interests, and shows them again', async () => {
    const interests = (await ana.get('/reference/interests')).body.items;
    const { status, body } = await change({
      version: 1,
      displayName: 'Ana M. Lee',
      headline: ' Data analyst ',
      summary: 'Line one\r\nLine two',
      city: 'St. Louis',
      state: 'MO',
      skillIds: [skills[0]!.id, skills[1]!.id, skills[2]!.id, skills[0]!.id],
      interestIds: [interests[0].id],
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({
      displayName: 'Ana M. Lee',
      headline: 'Data analyst',
      summary: 'Line one\nLine two',
      city: 'St. Louis',
      state: 'MO',
      version: 2,
      interests: [interests[0]],
    });
    expect(body.skills).toEqual(skills.slice(0, 3));
    expect((await ana.get('/me/profile')).body).toEqual(body);
    expect((await ana.get('/me')).body.displayName).toBe('Ana M. Lee');
  });

  it('changes only what was sent, and empty text removes a value', async () => {
    await change({ version: 1, headline: 'Analyst', skillIds: [skills[0]!.id] });
    const { body } = await change({ version: 2, headline: '', city: 'Reno' });
    expect(body).toMatchObject({ headline: null, city: 'Reno', skills: [skills[0]] });
    expect((await change({ version: 3, skillIds: [] })).body.skills).toEqual([]);
  });

  it.each([
    ['displayName', { displayName: ' ' }],
    ['headline', { headline: 'x'.repeat(121) }],
    ['headline', { headline: 'two\nlines' }],
    ['summary', { summary: 'x'.repeat(2001) }],
    ['state', { state: 'ZZ' }],
    ['state', { state: 'toString' }],
    ['skillIds', { skillIds: [999_999] }],
    ['skillIds', { skillIds: Array.from({ length: 31 }, (_, i) => i + 1) }],
    ['interestIds', { interestIds: [999_999] }],
    ['userId', { userId: '00000000-0000-4000-8000-000000000001' }],
    ['email', { email: 'other@example.com' }],
  ])('refuses an invalid or unexpected %s and saves nothing', async (field, details) => {
    const { status, body } = await change({ version: 1, city: 'Reno', ...details });
    expect(status).toBe(400);
    expect(body.fieldErrors[0].field).toBe(field);
    expect((await ana.get('/me/profile')).body).toMatchObject({ version: 1, city: null });
  });

  it('keeps the first of two simultaneous edits and explains the second', async () => {
    const answers = await Promise.all([
      change({ version: 1, city: 'Reno', skillIds: [skills[0]!.id] }),
      change({ version: 1, city: 'Boise', skillIds: [skills[1]!.id] }),
    ]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(answers.find(({ status }) => status === 409)!.body.code).toBe('VERSION_CONFLICT');
    const saved = answers.find(({ status }) => status === 200)!.body;
    expect((await ana.get('/me/profile')).body).toEqual(saved);
  });

  it('shows text that looks like a script as plain data', async () => {
    const headline = '<script>alert(1)</script>';
    const { body, headers } = await change({ version: 1, headline });
    expect(body.headline).toBe(headline);
    expect(headers.get('content-type')).toContain('application/json');
  });

  it('shows other people the profile without private details', async () => {
    await change({ version: 1, headline: 'Analyst' });
    const ben = new Visitor(server);
    await ben.join({ displayName: 'Ben Cruz' });
    const { status, body } = await ben.get(`/users/${anaId}`);
    expect(status).toBe(200);
    expect(Object.keys(body).sort()).toEqual(
      [
        'id',
        'displayName',
        'headline',
        'summary',
        'city',
        'state',
        'skills',
        'interests',
        'roles',
        'demoAccount',
      ].sort(),
    );
    expect(JSON.stringify(body)).not.toContain('@');
  });

  it('gives no way to change another person’s profile', async () => {
    const ben = new Visitor(server);
    await ben.join({ displayName: 'Ben Cruz' });
    for (const method of ['PATCH', 'PUT', 'POST', 'DELETE']) {
      const answer = await ben.change(method, `/users/${anaId}`, { headline: 'Changed' });
      expect([404, 405]).toContain(answer.status);
    }
    await ben.change('PATCH', '/me/profile', { version: 1, headline: 'Only mine' });
    expect((await ana.get('/me/profile')).body).toMatchObject({ headline: null, version: 1 });
  });

  it('answers the same for unknown, malformed, unverified and suspended people', async () => {
    const pending = (await new Visitor(server).register()).body.user.id;
    const suspended = (await new Visitor(server).join()).id;
    await database
      .updateTable('identity.users')
      .set({ status: 'SUSPENDED' })
      .where('id', '=', suspended)
      .execute();
    for (const id of [pending, suspended, crypto.randomUUID(), 'not-an-id', "1' or '1'='1"]) {
      const { status, body } = await ana.get(`/users/${encodeURIComponent(id)}`);
      expect(status).toBe(404);
      expect(body).toMatchObject({ code: 'NOT_FOUND', message: 'This item is not available.' });
    }
  });

  it('resumes onboarding at the first unfinished step', async () => {
    const step = (completedStep: number) => ana.change('PUT', '/me/onboarding', { completedStep });
    expect((await step(3)).body.onboardingStep).toBe(1); // steps cannot be skipped over
    expect((await step(1)).body.onboardingStep).toBe(2);
    expect((await step(1)).body.onboardingStep).toBe(2);
    expect((await ana.get('/auth/session')).body.user.onboardingStep).toBe(2);
    await step(2);
    expect((await step(3)).body.onboardingStep).toBeNull();
    expect((await step(4)).status).toBe(400);
  });
});
