import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE, type Database } from '../src/platform/index.js';
import { clearAccounts, startServer, type TestServer } from './support.js';
import { Visitor } from './visitor.js';

describe('U Connect social module', () => {
  let server: TestServer;
  let database: Database;
  let ana: Visitor;
  let anaId: string;
  let ben: Visitor;
  let benId: string;

  beforeAll(async () => {
    server = await startServer({ config: { DEMO_MODE: true } });
    database = server.app.get<Database>(DATABASE);
  });
  beforeEach(async () => {
    await clearAccounts();
    ana = new Visitor(server);
    anaId = (await ana.join({ displayName: 'Ana Lee' })).id;
    ben = new Visitor(server);
    benId = (await ben.join({ displayName: 'Ben Cruz' })).id;
  });
  afterAll(() => server?.close());

  it('creates, edits, reacts, comments, and enforces author ownership on posts', async () => {
    const created = await ana.change('POST', '/connect/posts', {
      postType: 'UPDATE',
      body: 'Shipping my first prototype update today!',
      linkUrl: 'https://github.com/example/demo',
      linkTitle: 'Demo repo',
    });
    expect(created.status).toBe(201);
    const postId = created.body.id as string;

    // Non-author cannot edit or delete
    expect((await ben.change('PATCH', `/connect/posts/${postId}`, { body: 'hijack' })).status).toBe(
      403,
    );
    expect((await ben.change('DELETE', `/connect/posts/${postId}`)).status).toBe(403);

    // Unsafe URLs are rejected
    expect(
      (
        await ana.change('POST', '/connect/posts', {
          postType: 'RESOURCE_SHARE',
          body: 'bad',
          linkUrl: 'javascript:alert(1)',
        })
      ).status,
    ).toBe(400);

    // Reaction & comment work
    const reacted = await ben.change('PUT', `/connect/posts/${postId}/reaction`, {
      reactionType: 'INSIGHTFUL',
    });
    expect(reacted.status).toBe(200);
    expect(reacted.body.count).toBe(1);

    const comment = await ben.change('POST', `/connect/posts/${postId}/comments`, {
      body: 'Awesome progress!',
    });
    expect(comment.status).toBe(201);
    expect((await ana.get(`/connect/posts/${postId}/comments`)).body.items).toHaveLength(1);

    // Author deletes own post
    expect((await ana.change('DELETE', `/connect/posts/${postId}`)).status).toBe(204);
    expect((await ana.get(`/connect/posts/${postId}`)).status).toBe(404);
  });

  it('supports U Help resolution only by the question author', async () => {
    const help = await ana.change('POST', '/connect/posts', {
      postType: 'HELP_REQUEST',
      body: 'How should I validate external links safely?',
    });
    expect(help.status).toBe(201);
    expect(help.body.helpStatus).toBe('OPEN');
    const postId = help.body.id as string;

    const reply = await ben.change('POST', `/connect/posts/${postId}/comments`, {
      body: 'Parse with new URL and require https: protocol.',
    });
    expect(
      (await ben.change('PATCH', `/connect/posts/${postId}`, { helpStatus: 'RESOLVED' })).status,
    ).toBe(403);

    const resolved = await ana.change('PATCH', `/connect/posts/${postId}`, {
      helpStatus: 'RESOLVED',
      acceptedCommentId: reply.body.id,
    });
    expect(resolved.status).toBe(200);
    expect(resolved.body.helpStatus).toBe('RESOLVED');
    expect(resolved.body.acceptedCommentId).toBe(reply.body.id);
  });

  it('keeps connections and following separate, dedupes requests, and honors blocks', async () => {
    // Follow is one-way and does not create a connection
    expect((await ana.change('PUT', `/connect/follows/${benId}`)).status).toBe(200);
    expect((await ana.get('/connect/connections')).body.items).toHaveLength(0);
    expect((await ana.get('/connect/follows')).body.items).toHaveLength(1);

    // Bidirectional duplicate request prevention
    const req = await ana.change('POST', '/connect/requests', { recipientId: benId });
    expect(req.status).toBe(201);
    expect((await ben.change('POST', '/connect/requests', { recipientId: anaId })).status).toBe(
      409,
    );

    // Sender cannot accept own request
    expect(
      (await ana.change('PATCH', `/connect/requests/${req.body.id}`, { status: 'ACCEPTED' }))
        .status,
    ).toBe(403);

    // Recipient accepts -> mutual connection
    expect(
      (await ben.change('PATCH', `/connect/requests/${req.body.id}`, { status: 'ACCEPTED' }))
        .status,
    ).toBe(200);
    expect((await ana.get('/connect/connections')).body.items).toHaveLength(1);
    expect((await ben.get('/connect/connections')).body.items).toHaveLength(1);

    // Blocking removes connection and hides profiles
    expect((await ana.change('PUT', `/connect/blocks/${benId}`)).status).toBe(200);
    expect((await ana.get('/connect/connections')).body.items).toHaveLength(0);
    expect((await ben.get(`/connect/people/${anaId}/summary`)).status).toBe(404);
  });

  it('computes SkillProof status server-side and refuses self-claimed REVIEWED status', async () => {
    const selfReported = await ana.change('POST', '/connect/skill-proofs', {
      skillName: 'React',
      description: 'Built small internal tools.',
    });
    expect(selfReported.status).toBe(201);
    expect(selfReported.body.status).toBe('SELF_REPORTED');

    const linked = await ana.change('POST', '/connect/skill-proofs', {
      skillName: 'TypeScript',
      description: 'Typed API client and schema layer.',
      githubUrl: 'https://github.com/example/ts-client',
    });
    expect(linked.status).toBe(201);
    expect(linked.body.status).toBe('EVIDENCE_LINKED');

    // Cannot pass status field directly
    expect(
      (
        await ana.change('POST', '/connect/skill-proofs', {
          skillName: 'Security',
          description: 'Claimed',
          status: 'REVIEWED',
        })
      ).status,
    ).toBe(400);

    // Other user cannot delete
    expect((await ben.change('DELETE', `/connect/skill-proofs/${linked.body.id}`)).status).toBe(
      403,
    );
  });

  it('supports Build in Public projects, Collaborations, Saved items, and Opportunities', async () => {
    const proj = await ana.change('POST', '/connect/projects', {
      title: 'Civic Data Map',
      description: 'Visualizing open transit metrics.',
      category: 'Engineering',
      status: 'BUILDING',
    });
    expect(proj.status).toBe(201);

    const collab = await ana.change('POST', '/connect/collaborations', {
      title: 'Need UX partner for Civic Map',
      description: 'Open weekend project.',
      category: 'Design',
      availabilityNote: '3 hrs/week',
      skillIds: [],
    });
    expect(collab.status).toBe(201);

    const interest = await ben.change(
      'POST',
      `/connect/collaborations/${collab.body.id}/interests`,
      {
        message: 'I can help design the map controls!',
      },
    );
    expect(interest.status).toBe(201);
    const interestId = interest.body.interests[0].id as string;
    expect(
      (
        await ana.change(
          'PATCH',
          `/connect/collaborations/${collab.body.id}/interests/${interestId}`,
          { status: 'ACCEPTED' },
        )
      ).status,
    ).toBe(200);

    // Saved items scoped strictly to owner
    const saved = await ben.change('POST', '/connect/saved', {
      itemType: 'EXTERNAL_LINK',
      externalUrl: 'https://developer.mozilla.org/',
      title: 'MDN Web Docs',
    });
    expect(saved.status).toBe(201);
    expect((await ana.change('DELETE', `/connect/saved/${saved.body.id}`)).status).toBe(404);

    // Opportunities include explainable live + simulated cross-module previews
    const opps = await ana.get('/connect/opportunities');
    expect(opps.status).toBe(200);
    expect(opps.body.items.some((i: { simulated: boolean }) => i.simulated)).toBe(true);
    expect(opps.body.items.some((i: { kind: string }) => i.kind === 'COLLABORATION')).toBe(true);

    // Clean up project reference for sanity
    await database.selectFrom('connect.circle').select('id').execute();
  });
});
