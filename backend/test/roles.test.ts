import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { ModulesContainer } from '@nestjs/core';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

describe('roles, permissions and workspaces', () => {
  let server: TestServer;
  let database: Database;
  let person: Visitor;
  let account: Awaited<ReturnType<Visitor['join']>>;

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
  });
  beforeEach(async () => {
    await clearAccounts();
    person = new Visitor(server);
    account = await person.join();
  });
  afterAll(() => server?.close());

  const addRole = (role: string) => person.post('/me/roles', { role });
  const open = (workspace: string) => person.change('PUT', '/me/workspace', { workspace });
  const give = (role_code: string) =>
    database
      .insertInto('identity.user_role')
      .values({ user_id: account.id, role_code, source: 'DEMO' })
      .execute();

  it('starts with the Professional role only', async () => {
    expect((await person.get('/me')).body).toMatchObject({
      roles: [{ code: 'PROFESSIONAL' }],
      workspaces: ['PROFESSIONAL'],
      workspace: 'PROFESSIONAL',
    });
  });

  it('adds several roles to the same account and profile', async () => {
    await addRole('FREELANCER');
    await addRole('LEARNER');
    const { status, body } = await addRole('CLIENT');
    expect(status).toBe(200);
    expect(body.id).toBe(account.id);
    expect(body.roles).toHaveLength(4);
    expect(body.workspaces).toEqual(['PROFESSIONAL', 'FREELANCER', 'CLIENT']); // none for Learner
    const profiles = await database.selectFrom('identity.user_profile').selectAll().execute();
    expect(profiles).toHaveLength(1);
  });

  it('adding a role twice changes nothing, even at the same moment', async () => {
    const answers = await Promise.all([1, 2, 3].map(() => addRole('CLIENT')));
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect((await person.get('/me')).body.roles).toHaveLength(2);
    const events = await database
      .selectFrom('platform.audit_event')
      .select('action')
      .where('action', '=', 'ROLE_ADDED')
      .execute();
    expect(events).toHaveLength(1);
  });

  it.each(['RECRUITER', 'ADMINISTRATOR', 'PROFESSIONAL'])('refuses %s', async (role) => {
    const { status, body } = await addRole(role);
    expect(status).toBe(403);
    expect(body.code).toBe('ROLE_RESTRICTED');
    expect((await person.get('/me')).body.roles).toHaveLength(1);
  });

  it('refuses an unknown role and extra fields', async () => {
    expect((await addRole('OWNER')).status).toBe(400);
    const extra = { role: 'CLIENT', userId: 'someone' };
    expect((await person.post('/me/roles', extra)).status).toBe(400);
  });

  it('switching workspace never changes permissions, roles, account or session', async () => {
    await addRole('FREELANCER');
    const before = (await addRole('CLIENT')).body;
    const cookie = person.cookies.get('__Host-sid');
    for (const workspace of ['FREELANCER', 'CLIENT', 'PROFESSIONAL']) {
      const { status, body } = await open(workspace);
      expect(status).toBe(200);
      expect(body).toEqual({ ...before, workspace });
    }
    expect(person.cookies.get('__Host-sid')).toBe(cookie);
  });

  it('refuses a workspace for a role not held, and records it', async () => {
    for (const workspace of ['FREELANCER', 'RECRUITER']) {
      expect((await open(workspace)).status).toBe(403);
    }
    expect((await person.get('/me')).body.workspace).toBe('PROFESSIONAL');
    const events = await database
      .selectFrom('platform.audit_event')
      .select(['action', 'detail'])
      .where('action', '=', 'ACCESS_REFUSED')
      .execute();
    expect(events.map(({ detail }) => detail).sort()).toEqual([
      'WORKSPACE:FREELANCER',
      'WORKSPACE:RECRUITER',
    ]);
  });

  it('a workspace named in a header or address has no effect', async () => {
    const { body: session } = await person.get('/auth/session');
    const answer = await person.send(
      'PUT',
      '/me/workspace?role=CLIENT&workspace=CLIENT',
      { workspace: 'CLIENT' },
      { 'x-csrf-token': session.csrfToken, 'x-role': 'CLIENT', 'x-workspace': 'CLIENT' },
    );
    expect(answer.status).toBe(403);
  });

  it('the database refuses a workspace for a role not held', async () => {
    await expect(
      database.updateTable('identity.user_preference').set({ workspace: 'CLIENT' }).execute(),
    ).rejects.toMatchObject({ code: '23503' });
  });

  it('applies a role given or removed elsewhere on the next request', async () => {
    expect((await open('RECRUITER')).status).toBe(403);
    await give('RECRUITER');
    expect((await open('RECRUITER')).status).toBe(200);
    await open('PROFESSIONAL');
    await database.deleteFrom('identity.user_role').where('role_code', '=', 'RECRUITER').execute();
    expect((await open('RECRUITER')).status).toBe(403);
  });

  /** Finds every endpoint in the running application, so that a new one cannot be forgotten. */
  function endpoints() {
    return [...server.app.get(ModulesContainer).values()].flatMap((module) =>
      [...module.controllers.values()].flatMap(({ metatype }) => {
        const prototype = (metatype as { prototype: Record<string, unknown> }).prototype;
        const base = Reflect.getMetadata(PATH_METADATA, metatype!) as string;
        return Object.getOwnPropertyNames(prototype).flatMap((name) => {
          const handler = prototype[name] as object;
          const method = Reflect.getMetadata(METHOD_METADATA, handler) as number | undefined;
          if (method === undefined || method === RequestMethod.ALL) return [];
          const part = Reflect.getMetadata(PATH_METADATA, handler) as string;
          const path = `/${base}/${part}`.replaceAll(/\/+/g, '/').replace(/(.)\/$/, '$1');
          return [`${RequestMethod[method]} ${path}`];
        });
      }),
    );
  }

  it('refuses visitors and unverified accounts everywhere except where listed here', async () => {
    const open = [
      'GET /health',
      'GET /auth/session',
      'POST /auth/login',
      'POST /auth/register',
      'GET /learn/certificates/verify/:code',
    ];
    const unverified = [
      'GET /me',
      'POST /auth/logout',
      'POST /auth/verify',
      'POST /auth/verification-code',
    ];
    const all = endpoints();
    expect(all).toEqual(expect.arrayContaining([...open, ...unverified]));
    expect(all.length).toBeGreaterThanOrEqual(17);
    const pending = new Visitor(server);
    expect((await pending.register()).status).toBe(201);
    for (const endpoint of all.filter((name) => !open.includes(name))) {
      const [method = '', path = ''] = endpoint.split(' ');
      const address = path.replace(':id', account.id);
      const visitor = new Visitor(server);
      expect([endpoint, (await visitor.change(method, address)).status]).toEqual([endpoint, 401]);
      if (unverified.includes(endpoint)) continue;
      const valid = endpoint === 'PUT /me/workspace' ? { workspace: 'PROFESSIONAL' } : undefined;
      const { status } = await pending.change(method, address, valid);
      expect([endpoint, status]).toEqual([endpoint, 403]);
    }
  }, 30_000);
});
