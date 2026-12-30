/** The only place in the application that talks to the server. */
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const TIMEOUT_MS = 10_000;

export interface FieldError {
  field: string;
  message: string;
}

export type ApiErrorKind = 'network' | 'timeout' | 'http' | 'format';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly code: string | undefined;
  readonly fieldErrors: FieldError[];
  readonly traceId: string | undefined;

  constructor(
    kind: ApiErrorKind,
    message: string,
    details: { status?: number; code?: string; fieldErrors?: FieldError[]; traceId?: string } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = details.status;
    this.code = details.code;
    this.fieldErrors = details.fieldErrors ?? [];
    this.traceId = details.traceId;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  /** Statuses, other than success, whose body is a normal answer. */
  accept?: number[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

async function readJson(response: Response): Promise<unknown> {
  const content = await response.text();
  if (!content) return undefined;
  try {
    return JSON.parse(content);
  } catch {
    return undefined;
  }
}

function toHttpError(response: Response, body: unknown): ApiError {
  const data = isObject(body) ? body : {};
  // A gateway answers without our error format when the server itself cannot be reached.
  if (response.status >= 502 && response.status <= 504 && !text(data.code)) {
    return new ApiError('network', 'The service cannot be reached. Try again shortly.', {
      status: response.status,
    });
  }
  return new ApiError('http', text(data.message) ?? 'Something went wrong. Try again.', {
    status: response.status,
    code: text(data.code),
    traceId: text(data.traceId) ?? response.headers.get('X-Trace-Id') ?? undefined,
    fieldErrors: Array.isArray(data.fieldErrors) ? (data.fieldErrors as FieldError[]) : [],
  });
}

let csrfToken: string | undefined;
let tokenRequest: Promise<void> | undefined;

/** The server ties this token to the session, so it is replaced after sign-in and sign-out. */
export function setCsrfToken(token: string | undefined) {
  csrfToken = token;
}

/** Requests made together share one token request. Separate ones would cancel each other out. */
function loadCsrfToken(): Promise<void> {
  tokenRequest ??= send<{ csrfToken?: string }>('/auth/session')
    .then((session) => setCsrfToken(session.csrfToken))
    .finally(() => {
      tokenRequest = undefined;
    });
  return tokenRequest;
}

/** Sends a request. Changes carry the anti-forgery token that the server requires. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if ((options.method ?? 'GET') === 'GET') return send<T>(path, options);
  if (!csrfToken) await loadCsrfToken();
  try {
    return await send<T>(path, options);
  } catch (error) {
    // Refused before anything was changed, so repeating it once with a new token is safe.
    if (!(error instanceof ApiError) || error.code !== 'CSRF_INVALID') throw error;
    await loadCsrfToken();
    return send<T>(path, options);
  }
}

async function send<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  if (csrfToken && (options.method ?? 'GET') !== 'GET') headers['X-CSRF-Token'] = csrfToken;

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'same-origin',
      signal,
    });
    body = await readJson(response);
  } catch (error) {
    if (options.signal?.aborted) throw error; // the page no longer needs the answer
    if (timeout.aborted) {
      throw new ApiError('timeout', 'The service took too long to answer. Try again.');
    }
    throw new ApiError('network', 'The service cannot be reached. Check your connection.');
  }

  if (response.status === 204) return undefined as T;
  if (!response.ok && !options.accept?.includes(response.status)) {
    throw toHttpError(response, body);
  }
  if (!isObject(body)) {
    if (!response.ok) throw toHttpError(response, body);
    throw new ApiError('format', 'The service sent an unexpected answer.');
  }
  return body as T;
}
