import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resetDemoPeople } from '../src/identity/demo/reset-demo.js';
import { DATABASE, type Database, loadConfig } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

const password = 'only-for-this-automated-test';

describe('demo accounts', () => {
  let server: TestServer;
  let database: Database;
  const signIn = (on: TestServer, email: string, secret = password) =>
    new Visitor(on).post('/auth/login', { email, password: secret });

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
    await clearAccounts();
    await resetDemoPeople(loadConfig().DB_NAME, password);
  });
  afterAll(() => server?.close());

  it.each([
    ['maya.torres', ['PROFESSIONAL', 'FREELANCER']],
    ['daniel.brooks', ['PROFESSIONAL', 'CLIENT']],
    ['priya.nair', ['PROFESSIONAL']],
    ['karen.whitfield', ['PROFESSIONAL', 'RECRUITER']],
    ['sam.okafor', ['PROFESSIONAL', 'FREELANCER', 'CLIENT']],
  ])('%s signs in normally and has the planned workspaces', async (name, workspaces) => {
    const { status, body } = await signIn(server, `${name}@example.com`);
    expect(status).toBe(200);
    expect(body.user).toMatchObject({ demoAccount: true, onboardingStep: null, workspaces });
  });

  it('have no shortcut: a wrong password is refused, and only the demo admin holds ADMINISTRATOR', async () => {
    expect((await signIn(server, 'sam.okafor@example.com', 'demo')).status).toBe(401);
    const administrators = await database
      .selectFrom('identity.user_role as ur')
      .innerJoin('identity.users as u', 'u.id', 'ur.user_id')
      .select(['u.email', 'u.is_demo'])
      .where('ur.role_code', '=', 'ADMINISTRATOR')
      .execute();
    expect(administrators).toEqual([{ email: 'alex.chen.admin@example.com', is_demo: true }]);
  });

  it('are refused when demo mode is off, even with the right password', async () => {
    const real = await startServer({ config: { DEMO_MODE: false } });
    try {
      const { status, body } = await signIn(real, 'sam.okafor@example.com');
      expect(status).toBe(403);
      expect(body.code).toBe('ACCOUNT_UNAVAILABLE');
    } finally {
      await real.close();
    }
  });

  it('can be reset without touching other accounts', async () => {
    const other = await new Visitor(server).join();
    const sam = new Visitor(server);
    await sam.post('/auth/login', { email: 'sam.okafor@example.com', password });
    await sam.change('PATCH', '/me/profile', { version: 1, headline: 'Changed' });
    await resetDemoPeople(loadConfig().DB_NAME, password);
    expect((await sam.get('/me')).status).toBe(401); // its old session ended
    const again = await signIn(server, 'sam.okafor@example.com');
    expect(again.status).toBe(200);
    const profiles = await database
      .selectFrom('identity.user_profile')
      .select(['user_id', 'headline'])
      .execute();
    expect(profiles).toHaveLength(10);
    expect(profiles.map(({ user_id }) => user_id)).toContain(other.id);
    expect(profiles.map(({ headline }) => headline)).not.toContain('Changed');
  });
});
