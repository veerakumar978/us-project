import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, setCsrfToken } from './client';

// A new Response each time, because its content can be read only once.
const answer = (status: number, body: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => reply(status, body));

const reply = (status: number, body: unknown) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

beforeEach(() => setCsrfToken(undefined));

describe('apiRequest', () => {
  it('returns data and sends JSON to the versioned address', async () => {
    const fetch = answer(200, { id: 1 });
    await expect(apiRequest('/things', { method: 'POST', body: { a: 1 } })).resolves.toEqual({
      id: 1,
    });
    expect(fetch).toHaveBeenCalledWith(
      '/api/v1/things',
      expect.objectContaining({ method: 'POST', body: '{"a":1}', credentials: 'same-origin' }),
    );
  });

  it('keeps field errors and the reference from the server', async () => {
    answer(400, {
      code: 'VALIDATION_FAILED',
      message: 'Check the highlighted fields.',
      fieldErrors: [{ field: 'title', message: 'Enter a title.' }],
      traceId: 'abc',
    });
    await expect(apiRequest('/things')).rejects.toMatchObject({
      kind: 'http',
      status: 400,
      code: 'VALIDATION_FAILED',
      traceId: 'abc',
      fieldErrors: [{ field: 'title', message: 'Enter a title.' }],
    });
  });

  it('reports a lost connection', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(apiRequest('/things')).rejects.toMatchObject({ kind: 'network' });
  });

  it('reports a gateway answer as an unreachable service', async () => {
    answer(502, '');
    await expect(apiRequest('/things')).rejects.toMatchObject({ kind: 'network', status: 502 });
  });

  it('reports a timeout', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('', 'AbortError'));
    await expect(apiRequest('/things')).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('refuses an answer that is not JSON', async () => {
    answer(200, '<html></html>');
    await expect(apiRequest('/things')).rejects.toMatchObject({ kind: 'format' });
  });

  it('loads one anti-forgery token for changes made together and sends it with each', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        reply(200, String(url).endsWith('/auth/session') ? { csrfToken: 'token-1' } : { ok: true }),
      );
    await Promise.all([
      apiRequest('/a', { method: 'POST' }),
      apiRequest('/b', { method: 'DELETE' }),
    ]);
    const calls = fetch.mock.calls.map(([url, init]) => [url, new Headers(init?.headers)] as const);
    expect(calls.map(([url]) => url)).toEqual(['/api/v1/auth/session', '/api/v1/a', '/api/v1/b']);
    expect(calls.slice(1).map(([, headers]) => headers.get('x-csrf-token'))).toEqual([
      'token-1',
      'token-1',
    ]);
  });

  it('repeats a change once with a new token, and never more than once', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        String(url).endsWith('/auth/session')
          ? reply(200, { csrfToken: 'token' })
          : reply(403, { code: 'CSRF_INVALID', message: 'Out of date.' }),
      );
    await expect(apiRequest('/a', { method: 'POST' })).rejects.toMatchObject({
      code: 'CSRF_INVALID',
    });
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/a'))).toHaveLength(2);
  });
});
