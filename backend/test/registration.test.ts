import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database, loadConfig } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { newEmail, PASSWORD, Visitor } from './visitor.js';

describe('registration and verification', () => {
  let server: TestServer;
  let database: Database;
  let visitor: Visitor;

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
  });
  beforeEach(async () => {
    await clearAccounts();
    visitor = new Visitor(server);
  });
  afterAll(() => server?.close());

  const countUsers = async () =>
    (await database.selectFrom('identity.users').select('id').execute()).length;

  it('creates one unverified account with the Professional role and a labelled demo code', async () => {
    const { status, body } = await visitor.register({ email: ' Ana.Lee@Example.com ' });
    expect(status).toBe(201);
    expect(body.user).toMatchObject({
      email: 'ana.lee@example.com',
      status: 'PENDING_VERIFICATION',
      roles: [{ code: 'PROFESSIONAL', name: 'Professional' }],
      permissions: [],
    });
    expect(body.verification).toMatchObject({ simulated: true, code: /^\d{6}$/ });
    expect(JSON.stringify(body)).not.toMatch(/argon2|password|hash/i);
  });

  it('stores only an Argon2id hash of the password and a hash of the code', async () => {
    const { body } = await visitor.register();
    const stored = await database
      .selectFrom('identity.credential as c')
      .innerJoin('identity.verification_code as v', 'v.user_id', 'c.user_id')
      .select(['c.password_hash', 'v.code_hash'])
      .executeTakeFirstOrThrow();
    expect(stored.password_hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(stored.code_hash).not.toContain(body.verification.code);
  });

  it.each([
    ['displayName', { displayName: '   ' }],
    ['displayName', { displayName: 'a'.repeat(81) }],
    ['displayName', { displayName: 'Ana\u202eeeL' }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: undefined }],
    ['password', { password: 'short' }],
    ['password', { password: 'a'.repeat(129) }],
    ['password', { password: 'Password1234' }],
    ['password', { password: 'aaaaaaaaaaaaaa' }],
    ['password', { email: 'jordan.smith@example.com', password: 'jordan.smith1' }],
    ['status', { status: 'ACTIVE' }],
    ['roles', { roles: ['ADMINISTRATOR'] }],
  ])('refuses an invalid or unexpected %s and creates nothing', async (field, details) => {
    const { status, body } = await visitor.register(details);
    expect(status).toBe(400);
    expect(body.fieldErrors.map((e: { field: string }) => e.field)).toEqual([field]);
    expect(await countUsers()).toBe(0);
  });

  it('refuses the same email in a different letter case', async () => {
    const email = newEmail();
    await visitor.register({ email });
    const { status, body } = await new Visitor(server).register({ email: email.toUpperCase() });
    expect(status).toBe(409);
    expect(body.code).toBe('EMAIL_IN_USE');
    expect(await countUsers()).toBe(1);
  });

  it('creates one account when the form is submitted several times at once', async () => {
    const email = newEmail();
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => new Visitor(server).register({ email })),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409]);
    expect(await countUsers()).toBe(1);
  });

  it('refuses registration without the anti-forgery token', async () => {
    const answer = await visitor.send('POST', '/auth/register', {
      displayName: 'Ana',
      email: newEmail(),
      password: PASSWORD,
    });
    expect(answer.status).toBe(403);
    expect(await countUsers()).toBe(0);
  });

  it('activates the account with the right code and gives the session a new ID', async () => {
    const { body } = await visitor.register();
    const before = visitor.cookies.get('__Host-sid');
    expect(before).toBeTruthy();
    const { status, body: verified } = await visitor.post('/auth/verify', {
      code: body.verification.code,
    });
    expect(status).toBe(200);
    expect(verified.user).toMatchObject({
      status: 'ACTIVE',
      verificationSimulated: true,
      onboardingStep: 1,
    });
    expect(visitor.cookies.get('__Host-sid')).not.toBe(before);
    expect((await visitor.get('/me')).body.id).toBe(body.user.id);
    expect((await visitor.post('/auth/verify', { code: '000000' })).status).toBe(409);
  });

  it('leaves the account unverified after a wrong code and stops after five attempts', async () => {
    const { body } = await visitor.register();
    const right: string = body.verification.code;
    const wrong = right === '111111' ? '222222' : '111111';
    const token = { 'x-csrf-token': (await visitor.get('/auth/session')).body.csrfToken };
    const answers = await Promise.all(
      Array.from({ length: 8 }, () => visitor.send('POST', '/auth/verify', { code: wrong }, token)),
    );
    const codes = answers.map((answer) => answer.body.code);
    expect(codes.filter((code) => code === 'CODE_INCORRECT')).toHaveLength(5);
    expect(codes.filter((code) => code === 'CODE_EXPIRED')).toHaveLength(3);
    expect((await visitor.post('/auth/verify', { code: right })).body.code).toBe('CODE_EXPIRED');
    expect((await visitor.get('/me')).body.status).toBe('PENDING_VERIFICATION');

    const fresh = await visitor.post('/auth/verification-code');
    expect(fresh.body.verification.simulated).toBe(true);
    const verified = await visitor.post('/auth/verify', { code: fresh.body.verification.code });
    expect(verified.status).toBe(200);
  });

  it('refuses an expired code', async () => {
    const { body } = await visitor.register();
    await sql`update identity.verification_code set expires_at = now() - interval '1 second'`.execute(
      database,
    );
    const answer = await visitor.post('/auth/verify', { code: body.verification.code });
    expect(answer.body.code).toBe('CODE_EXPIRED');
  });

  it('limits new codes and registrations', async () => {
    await visitor.register();
    for (let i = 0; i < 10; i += 1) {
      expect((await visitor.post('/auth/verification-code')).status).toBe(200);
    }
    const limited = await visitor.post('/auth/verification-code');
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe('TOO_MANY_ATTEMPTS');

    const answers = await Promise.all(
      Array.from({ length: 21 }, () => new Visitor(server).register()),
    );
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(19); // one was used above
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(2);
  });

  it('records events without the email, password or code', async () => {
    const email = newEmail();
    const { body } = await visitor.register({ email });
    await visitor.post('/auth/verify', { code: body.verification.code });
    const events = await database.selectFrom('platform.audit_event').selectAll().execute();
    expect(events.map(({ action }) => action)).toEqual(['ACCOUNT_REGISTERED', 'ACCOUNT_VERIFIED']);
    const text = JSON.stringify(events);
    for (const secret of [email, PASSWORD, body.verification.code]) {
      expect(text).not.toContain(`"${secret}"`);
    }
  });

  it('is closed when demo mode is off, and earlier simulated accounts stop working', async () => {
    await visitor.join();
    const real = await startServer({ config: { DEMO_MODE: false } });
    try {
      const { status, body } = await new Visitor(real).register();
      expect(status).toBe(503);
      expect(body.code).toBe('VERIFICATION_UNAVAILABLE');
      const same = new Visitor(real);
      visitor.cookies.forEach((value, name) => same.cookies.set(name, value));
      expect((await same.get('/me')).status).toBe(401);
    } finally {
      await real.close();
    }
  });

  it('production refuses to start with demo mode on', () => {
    const before = { ...process.env };
    try {
      loadConfig(); // fills the other settings
      Object.assign(process.env, { APP_ENV: 'production', DEMO_MODE: 'true' });
      expect(() => loadConfig()).toThrow('DEMO_MODE must be off in production.');
    } finally {
      process.env = before;
    }
  });
});
