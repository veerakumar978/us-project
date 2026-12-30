import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedChatDemo } from '../src/chat/demo/seed-chat-demo.js';
import { resetDemoPeople } from '../src/identity/demo/reset-demo.js';
import { loadConfig } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

const DEMO_PW = 'DemoPassword123!';

describe('U CHAT complete end-to-end backend & security suite', () => {
  let server: TestServer;
  let priya: Visitor;
  let maya: Visitor;
  let outsider: Visitor;
  let admin: Visitor;

  beforeAll(async () => {
    await clearAccounts();
    const dbName = loadConfig().DB_NAME;
    await resetDemoPeople(dbName, DEMO_PW);
    await seedChatDemo(dbName);
    server = await startServer({ config: { DEMO_MODE: true } });

    priya = new Visitor(server);
    maya = new Visitor(server);
    outsider = new Visitor(server);
    admin = new Visitor(server);

    await Promise.all([
      priya.post('/auth/login', { email: 'priya.nair@example.com', password: DEMO_PW }),
      maya.post('/auth/login', { email: 'maya.torres@example.com', password: DEMO_PW }),
      outsider.post('/auth/login', { email: 'david.kim.mentor@example.com', password: DEMO_PW }),
      admin.post('/auth/login', { email: 'alex.chen.admin@example.com', password: DEMO_PW }),
    ]);
  }, 30_000);

  afterAll(async () => {
    await server?.close();
  });

  it('enforces auth, RBAC, and strict conversation membership boundaries', async () => {
    const anon = new Visitor(server);
    expect((await anon.get('/chat/home')).status).toBe(401);
    expect((await priya.get('/chat/admin/overview')).status).toBe(403);
    expect((await priya.get('/chat/admin/reports')).status).toBe(403);

    const convs = await priya.get('/chat/conversations');
    expect(convs.status).toBe(200);
    const dm = (convs.body.items as { id: string; kind: string }[]).find(
      (c) => c.kind === 'DIRECT',
    )!;
    // Outsider cannot read Priya/Maya direct messages
    expect((await outsider.get(`/chat/conversations/${dm.id}/messages`)).status).toBe(404);
  });

  it('handles idempotent 1:1 messaging, edit, react, pin, save, delete and search', async () => {
    const convs = await priya.get('/chat/conversations');
    const dm = (convs.body.items as { id: string; kind: string }[]).find(
      (c) => c.kind === 'DIRECT',
    )!;

    const sent1 = await priya.post(`/chat/conversations/${dm.id}/messages`, {
      clientId: 'idem-key-1234',
      body: 'Unique persisted hello message.',
    });
    expect(sent1.status).toBe(201);
    expect(sent1.body.duplicate).toBe(false);

    // Duplicate retry with same clientId must NOT create a second message
    const retry = await priya.post(`/chat/conversations/${dm.id}/messages`, {
      clientId: 'idem-key-1234',
      body: 'Unique persisted hello message.',
    });
    expect(retry.status).toBe(201);
    expect(retry.body.duplicate).toBe(true);
    expect(retry.body.id).toBe(sent1.body.id);

    const msgId = sent1.body.id as string;
    expect(
      (await priya.change('PUT', `/chat/messages/${msgId}`, { body: 'Edited hello message.' }))
        .status,
    ).toBe(200);
    expect((await maya.post(`/chat/messages/${msgId}/reactions`, { emoji: '👍' })).status).toBe(
      201,
    );
    expect((await priya.post(`/chat/messages/${msgId}/pin`, {})).status).toBe(201);
    expect((await priya.post(`/chat/messages/${msgId}/save`, {})).status).toBe(201);

    const search = await maya.get('/chat/search?q=Edited%20hello');
    expect(search.status).toBe(200);
    expect(search.body.messages.length).toBeGreaterThanOrEqual(1);

    // Outsider's search MUST NOT leak private messages
    const leak = await outsider.get('/chat/search?q=Edited%20hello');
    expect(leak.body.messages).toHaveLength(0);

    expect((await priya.change('DELETE', `/chat/messages/${msgId}`)).status).toBe(200);
  });

  it('supports groups, removed-member lockout, workroom tasks, action messages, polls & channels', async () => {
    const grp = await priya.post('/chat/conversations', {
      kind: 'GROUP',
      title: 'Security Review Squad',
      memberIds: ['00000000-0000-4000-8000-000000000001'],
    });
    expect(grp.status).toBe(201);
    const gid = grp.body.id as string;

    // Maya can post while member
    expect(
      (
        await maya.post(`/chat/conversations/${gid}/messages`, {
          clientId: 'm-ok-1',
          body: 'In group.',
        })
      ).status,
    ).toBe(201);

    // Priya removes Maya -> Maya immediately loses access!
    expect(
      (
        await priya.change(
          'DELETE',
          `/chat/conversations/${gid}/members/00000000-0000-4000-8000-000000000001`,
        )
      ).status,
    ).toBe(200);
    expect((await maya.get(`/chat/conversations/${gid}/messages`)).status).toBe(404);

    // Workroom tasks + structured action message
    const wr = await priya.post('/chat/conversations', {
      kind: 'WORKROOM',
      title: 'API Integration Workroom',
      workroomType: 'PROJECT',
    });
    const wrId = wr.body.id as string;
    const task = await priya.post(`/chat/conversations/${wrId}/tasks`, {
      title: 'Finalize schema',
    });
    expect(task.status).toBe(201);
    expect(
      (await priya.change('PUT', `/chat/tasks/${task.body.id}`, { status: 'COMPLETED' })).status,
    ).toBe(200);

    const action = await priya.post(`/chat/conversations/${wrId}/actions`, {
      actionType: 'APPROVAL',
      title: 'Approve deployment checklist',
    });
    expect(action.status).toBe(201);
    expect(
      (await priya.post(`/chat/actions/${action.body.id}/respond`, { response: 'ACCEPTED' }))
        .status,
    ).toBe(201);

    // Channel discovery, join & poll voting
    const ch = await priya.get('/chat/channels/discover');
    expect(ch.status).toBe(200);
    const chanId = ch.body.items[0].id as string;
    expect((await maya.post(`/chat/channels/${chanId}/join`, {})).status).toBe(201);
    const poll = await priya.post(`/chat/conversations/${chanId}/polls`, {
      question: 'Best day for demo?',
      options: ['Tuesday', 'Thursday'],
    });
    const vote = await maya.post(`/chat/polls/${poll.body.id}/vote`, { optionIndex: 1 });
    expect(vote.body.totalVotes).toBe(1);
  });

  it('enforces attachment allowlist, membership-checked downloads, meetings, call signaling & moderation', async () => {
    const convs = await priya.get('/chat/conversations');
    const dmId = (convs.body.items as { id: string; kind: string }[]).find(
      (c) => c.kind === 'DIRECT',
    )!.id;

    // Executable upload blocked
    const bad = await priya.post(`/chat/conversations/${dmId}/files`, {
      fileName: 'malware.exe',
      mimeType: 'application/octet-stream',
      contentBase64: Buffer.from('nope').toString('base64'),
    });
    expect(bad.status).toBe(400);

    // Valid text upload succeeds; Maya downloads; outsider denied
    const ok = await priya.post(`/chat/conversations/${dmId}/files`, {
      fileName: 'agenda.txt',
      mimeType: 'text/plain',
      contentBase64: Buffer.from('Sprint agenda').toString('base64'),
    });
    expect(ok.status).toBe(201);
    expect((await outsider.get(`/chat/files/${ok.body.id}/download`)).status).toBe(404);
    const dlRes = await fetch(`${server.url}/chat/files/${ok.body.id}/download`, {
      headers: {
        'x-forwarded-proto': 'https',
        cookie: [...maya.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
      },
    });
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await dlRes.text()).toBe('Sprint agenda');

    // Meeting & call signaling
    const start = new Date(Date.now() + 86_400_000).toISOString();
    const end = new Date(Date.now() + 90_000_000).toISOString();
    const mtg = await priya.post('/chat/meetings', {
      conversationId: dmId,
      title: 'Architecture Sync',
      startsAt: start,
      endsAt: end,
    });
    expect(mtg.status).toBe(201);

    const call = await priya.post('/chat/calls', { conversationId: dmId, callType: 'AUDIO' });
    expect(call.status).toBe(201);
    expect(call.body.status).toBe('RINGING');
    expect(
      (await maya.post(`/chat/calls/${call.body.id}/state`, { action: 'ACCEPT' })).status,
    ).toBe(201);

    // Report & moderator action (aggregate admin overview never leaks private bodies)
    const rep = await maya.post('/chat/reports', {
      targetType: 'GROUP',
      targetId: dmId,
      reason: 'Testing moderation audit trail.',
      reportedExcerpt: 'Sample user-submitted excerpt.',
    });
    expect(rep.status).toBe(201);
    const mod = await admin.post(`/chat/admin/reports/${rep.body.id}/moderate`, {
      action: 'WARNING_ISSUED',
      notes: 'Policy reviewed and logged.',
    });
    expect(mod.status).toBe(201);

    const overview = await admin.get('/chat/admin/overview');
    expect(overview.status).toBe(200);
    expect(overview.body.totalConversations).toBeGreaterThanOrEqual(4);
  });
});
