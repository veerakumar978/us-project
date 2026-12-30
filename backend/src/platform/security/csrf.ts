import { doubleCsrf } from 'csrf-csrf';
import type { Request } from 'express';
import { AppError } from '../errors/app-error.js';

/**
 * Stops other websites from making changes as our user. The token is tied to a secret and to the
 * session, and must be sent in a header, which another website cannot do.
 */
export function createCsrf(secret: string, sessionIdentifier: (request: Request) => string) {
  const { generateCsrfToken, validateRequest } = doubleCsrf({
    getSecret: () => secret,
    getSessionIdentifier: sessionIdentifier,
    cookieName: '__Host-csrf',
    cookieOptions: { httpOnly: true, secure: true, sameSite: 'lax', path: '/' },
    getCsrfTokenFromRequest: (request) => request.headers['x-csrf-token'],
  });
  const reading = new Set(['GET', 'HEAD', 'OPTIONS']);
  return {
    generateCsrfToken,
    check(request: Request) {
      if (reading.has(request.method) || validateRequest(request)) return;
      throw new AppError(403, 'CSRF_INVALID', 'Your page is out of date. Reload and try again.');
    },
  };
}

export type Csrf = ReturnType<typeof createCsrf>;
export const CSRF = Symbol('CSRF');
