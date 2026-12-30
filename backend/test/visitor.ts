import { randomUUID } from 'node:crypto';
import type { TestServer } from './support.js';

export interface Answer<T = any> {
  status: number;
  headers: Headers;
  body: T;
}

export const PASSWORD = 'violet-harbor-lantern-42';
export const newEmail = () => `test-${randomUUID()}@example.com`;

/** Behaves like a browser: keeps cookies and sends the anti-forgery token with every change. */
export class Visitor {
  readonly cookies = new Map<string, string>();
  readonly setCookies: string[] = [];

  constructor(private readonly server: TestServer) {}

  async send<T = any>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Answer<T>> {
    const response = await fetch(this.server.url + path, {
      method,
      headers: {
        'x-forwarded-proto': 'https', // as the frontend server or a hosting proxy does
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      this.setCookies.push(line);
      const [pair = ''] = line.split(';');
      const at = pair.indexOf('=');
      this.cookies.set(pair.slice(0, at), pair.slice(at + 1));
    }
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      body: (text ? JSON.parse(text) : undefined) as T,
    };
  }

  get = (path: string) => this.send('GET', path);

  async change(method: string, path: string, body?: unknown) {
    const { body: session } = await this.get('/auth/session');
    return this.send(method, path, body, { 'x-csrf-token': session.csrfToken });
  }

  post = (path: string, body?: unknown) => this.change('POST', path, body);

  register = (details: Record<string, unknown> = {}) =>
    this.post('/auth/register', {
      displayName: 'Test Person',
      email: newEmail(),
      password: PASSWORD,
      ...details,
    });

  /** Registers, verifies and returns the account. */
  async join(details: Record<string, unknown> = {}) {
    const registered = await this.register(details);
    if (registered.status !== 201) throw new Error(JSON.stringify(registered.body));
    const verified = await this.post('/auth/verify', { code: registered.body.verification.code });
    if (verified.status !== 200) throw new Error(JSON.stringify(verified.body));
    return verified.body.user as { id: string; email: string } & Record<string, any>;
  }
}
