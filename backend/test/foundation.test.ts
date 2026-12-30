import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTOR_RESOLVER, CSRF, type Csrf, DATABASE, type Database } from '../src/platform/index.js';
import { startServer, type TestServer } from './support.js';

/** Runs the real application against the real PostgreSQL test database. */
describe('foundation', () => {
  let server: TestServer;
  let database: Database;
  const someone = { 'x-test-user': 'someone' };

  beforeAll(async () => {
    server = await startServer({
      change: (module) => {
        const provider = module.providers?.find(
          (p) => typeof p === 'object' && 'provide' in p && p.provide === ACTOR_RESOLVER,
        );
        Object.assign(provider!, {
          useValue: {
            resolve: async (request: { headers: Record<string, string> }) =>
              request.headers['x-test-user']
                ? { userId: 'test', status: 'ACTIVE', permissions: new Set() }
                : null,
          },
        });
      },
    });
    database = server.app.get<Database>(DATABASE);
  });
  afterAll(() => server?.close());

  it('uses the test database', async () => {
    const { rows } = await sql<{ name: string }>`select current_database() as name`.execute(
      database,
    );
    expect(rows[0]?.name).toBe('unified_test');
  });

  it('health is public and reports the database', async () => {
    const response = await fetch(`${server.url}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'UP', database: 'UP' });
    expect(response.headers.get('x-trace-id')).toBeTruthy();
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('everything else needs sign-in', async () => {
    const response = await fetch(`${server.url}/anything`);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      code: 'NOT_SIGNED_IN',
      traceId: response.headers.get('x-trace-id'),
    });
  });

  it('changes without an anti-forgery token are refused', async () => {
    const response = await fetch(`${server.url}/health`, { method: 'POST', headers: someone });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'CSRF_INVALID' });
  });

  it('unknown addresses and wrong methods use the standard error', async () => {
    const missing = await fetch(`${server.url}/missing`, { headers: someone });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ code: 'NOT_FOUND' });

    let cookie = '';
    const token = server.app
      .get<Csrf>(CSRF)
      .generateCsrfToken(
        { cookies: {} } as never,
        { cookie: (name: string, value: string) => (cookie = `${name}=${value}`) } as never,
      );
    const wrongMethod = await fetch(`${server.url}/health`, {
      method: 'POST',
      headers: { ...someone, cookie: encodeURI(cookie), 'x-csrf-token': token },
    });
    expect(wrongMethod.status).toBe(405);
    expect(await wrongMethod.json()).toMatchObject({ code: 'METHOD_NOT_ALLOWED' });
  });

  it('the application account cannot change the database structure', async () => {
    await expect(
      sql`create table identity.not_allowed (id int)`.execute(database),
    ).rejects.toMatchObject({ code: '42501' });
  });
});
