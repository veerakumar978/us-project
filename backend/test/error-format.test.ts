import { Body, Controller, Get, Post } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CSRF, Public, ZodPipe } from '../src/platform/index.js';
import { startServer, type TestServer } from './support.js';

const sample = z.strictObject({ title: z.string().trim().min(1, 'Enter a title.') });

@Controller('sample')
@Public()
class SampleController {
  @Post()
  create(@Body(new ZodPipe(sample)) body: z.output<typeof sample>) {
    return body;
  }

  @Get('failure')
  fail() {
    throw new Error('internal detail');
  }
}

describe('error format', () => {
  let server: TestServer;
  const send = (body: string) =>
    fetch(`${server.url}/sample`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });

  beforeAll(async () => {
    server = await startServer({
      change: (module) => {
        module.controllers = [SampleController, ...(module.controllers ?? [])];
      },
      beforeConfigure: (app) => {
        app.get(CSRF).check = () => {}; // covered by its own tests
      },
    });
  });
  afterAll(() => server?.close());

  it('names invalid fields', async () => {
    const response = await send('{"title":" "}');
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      fieldErrors: [{ field: 'title', message: 'Enter a title.' }],
    });
  });

  it('treats broken JSON as a bad request', async () => {
    const response = await send('{');
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('hides internal details of unexpected failures', async () => {
    const response = await fetch(`${server.url}/sample/failure`);
    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).toContain('SERVER_ERROR');
    expect(text).not.toContain('internal detail');
  });
});
