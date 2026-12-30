import { describe, expect, it, vi } from 'vitest';
import { apiRequest } from './client';

const answer = (status: number, body: unknown) =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
    );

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
});
