import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { newEmail, PASSWORD, Visitor } from './visitor.js';

const SESSION = '__Host-sid';

describe('sign-in and sessions', () => {
  let server: TestServer;
  let database: Database;
  let email: string;
  let visitor: Visitor;

  const signIn = (who: Visitor, password = PASSWORD, address = email) =>
    who.post('/auth/login', { email: address, password });

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
  });
  beforeEach(async () => {
    await clearAccounts();
    email = newEmail();
    await new Visitor(server).join({ email });
    visitor = new Visitor(server);
  });
  afterAll(() => server?.close());

  it('signs in with any letter case and restores the session on the next visit', async () => {
    expect((await visitor.get('/auth/session')).body.user).toBeNull();
    const { status, body } = await signIn(visitor, PASSWORD, email.toUpperCase());
    expect(status).toBe(200);
    expect(body.user).toMatchObject({ email, status: 'ACTIVE' });
    expect((await visitor.get('/auth/session')).body.user.email).toBe(email);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await signIn(visitor, 'not the right one');
    const unknown = await signIn(visitor, PASSWORD, newEmail());
    expect(wrong.status).toBe(401);
    expect({ ...unknown.body, traceId: '' }).toEqual({ ...wrong.body, traceId: '' });
    expect(wrong.body.message).toBe('The email or password is not correct.');
    expect(visitor.cookies.has(SESSION)).toBe(false);
  });

  it('protects the cookie and creates none for visitors', async () => {
    await visitor.get('/auth/session');
    expect(visitor.cookies.has(SESSION)).toBe(false);
    await signIn(visitor);
    const cookie = visitor.setCookies.findLast((line) => line.startsWith(SESSION))!;
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) {
      expect(cookie).toContain(part);
    }
    expect(cookie).not.toContain('Domain');
  });

  it('never sends the session cookie over an unprotected connection', async () => {
    const { body } = await visitor.get('/auth/session');
    const answer = await visitor.send(
      'POST',
      '/auth/login',
      { email, password: PASSWORD },
      { 'x-csrf-token': body.csrfToken, 'x-forwarded-proto': 'http' },
    );
    expect(answer.headers.getSetCookie().some((line) => line.startsWith(SESSION))).toBe(false);
  });

  it('ignores a session ID planted before sign-in', async () => {
    visitor.cookies.set(SESSION, 's%3Aplanted.signature');
    await signIn(visitor);
    const first = visitor.cookies.get(SESSION);
    expect(first).not.toContain('planted');
    await signIn(visitor);
    expect(visitor.cookies.get(SESSION)).not.toBe(first);
    const copy = new Visitor(server);
    copy.cookies.set(SESSION, first!);
    expect((await copy.get('/me')).status).toBe(401);
  });

  it('sign-out ends the session on the server, so a copied cookie stops working', async () => {
    await signIn(visitor);
    const copy = new Visitor(server);
    copy.cookies.set(SESSION, visitor.cookies.get(SESSION)!);
    expect((await copy.get('/me')).status).toBe(200);
    expect((await visitor.post('/auth/logout')).status).toBe(204);
    expect((await copy.get('/me')).status).toBe(401);
    expect((await visitor.get('/me')).status).toBe(401);
  });

  it('ends an idle session and one that reached the maximum length', async () => {
    await signIn(visitor);
    await sql`update platform.session set expire = now() - interval '1 second'`.execute(database);
    expect((await visitor.get('/me')).status).toBe(401);

    await signIn(visitor);
    await sql`update platform.session set sess = jsonb_set(sess::jsonb, '{startedAt}',
      to_jsonb((extract(epoch from now()) * 1000)::bigint - 8 * 3600000 - 1000))::json`.execute(
      database,
    );
    expect((await visitor.get('/me')).status).toBe(401);
  });

  it('extends the idle time while the person is active', async () => {
    await signIn(visitor);
    await sql`update platform.session set expire = now() + interval '1 minute'`.execute(database);
    await visitor.get('/me');
    const { rows } = await sql<{ long: boolean }>`
      select expire > now() + interval '20 minutes' as long from platform.session
      where sess->>'userId' is not null order by expire desc limit 1`.execute(database);
    expect(rows[0]?.long).toBe(true);
  });

  it('refuses an anti-forgery token from another session', async () => {
    await signIn(visitor);
    const other = new Visitor(server);
    const { body } = await other.get('/auth/session');
    visitor.cookies.set('__Host-csrf', other.cookies.get('__Host-csrf')!);
    const answer = await visitor.send('POST', '/auth/logout', undefined, {
      'x-csrf-token': body.csrfToken,
    });
    expect(answer.status).toBe(403);
    expect((await visitor.get('/me')).status).toBe(200);
  });

  it('tells a suspended person only after the right password, and stops them at once', async () => {
    await signIn(visitor);
    await database.updateTable('identity.users').set({ status: 'SUSPENDED' }).execute();
    expect((await visitor.get('/me')).status).toBe(401);
    expect((await signIn(new Visitor(server), 'not the right one')).body.code).toBe(
      'SIGN_IN_FAILED',
    );
    const refused = await signIn(new Visitor(server));
    expect(refused.status).toBe(403);
    expect(refused.body.code).toBe('ACCOUNT_UNAVAILABLE');
  });

  it('lets an unverified person sign in only to finish verification', async () => {
    const pending = newEmail();
    await new Visitor(server).register({ email: pending });
    const { body } = await signIn(visitor, PASSWORD, pending);
    expect(body.user).toMatchObject({ status: 'PENDING_VERIFICATION', permissions: [] });
    const code = (await visitor.post('/auth/verification-code')).body.verification.code;
    expect((await visitor.post('/auth/verify', { code })).status).toBe(200);
  });

  it('stops password guessing, even with guesses sent together', async () => {
    const token = (await visitor.get('/auth/session')).body.csrfToken;
    const guess = () =>
      visitor.send(
        'POST',
        '/auth/login',
        { email, password: 'not the right one' },
        { 'x-csrf-token': token },
      );
    const statuses = (await Promise.all(Array.from({ length: 12 }, guess))).map((a) => a.status);
    expect(statuses.filter((status) => status === 401).length).toBeLessThanOrEqual(5);
    while ((await guess()).status === 401);
    const blocked = await signIn(visitor);
    expect(blocked.status).toBe(429);

    await sql`update platform.rate_limit_attempt set occurred_at = now() - interval '16 minutes'`.execute(
      database,
    );
    expect((await signIn(visitor)).status).toBe(200);
  });

  it('does not count successful sign-ins as attempts', async () => {
    for (let i = 0; i < 7; i += 1) {
      expect((await signIn(new Visitor(server))).status).toBe(200);
    }
  });

  it('stores neither emails nor addresses with attempts, and audits without secrets', async () => {
    await signIn(visitor, 'not the right one');
    await signIn(visitor);
    await visitor.post('/auth/logout');
    const attempts = await database.selectFrom('platform.rate_limit_attempt').selectAll().execute();
    const events = await database
      .selectFrom('platform.audit_event')
      .selectAll()
      .orderBy('id')
      .execute();
    expect(events.map(({ action }) => action).slice(-3)).toEqual([
      'SIGN_IN_FAILED',
      'SIGNED_IN',
      'SIGNED_OUT',
    ]);
    const text = JSON.stringify([attempts, events]);
    for (const secret of [email, PASSWORD, 'not the right one', '127.0.0.1']) {
      expect(text).not.toContain(secret);
    }
  });

  it('audit events cannot be changed or removed by the application', async () => {
    await expect(
      sql`update platform.audit_event set action = 'X'`.execute(database),
    ).rejects.toMatchObject({ code: '42501' });
    await expect(sql`delete from platform.audit_event`.execute(database)).rejects.toMatchObject({
      code: '42501',
    });
  });
});
