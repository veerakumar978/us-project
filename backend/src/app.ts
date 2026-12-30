import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { type AppConfig, CSRF, type Csrf, type Sessions, SESSIONS } from './platform/index.js';

/**
 * Express 5 treats string "1" as an IP literal, so convert numeric/boolean env values properly.
 * On Render behind Cloudflare + Render's edge proxy, trust the immediate hop when unset.
 */
function parseTrustProxy(value: string): boolean | number | string {
  const trimmed = value.trim().toLowerCase();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  if (process.env.RENDER === 'true' && trimmed === 'uniquelocal') return 1;
  return value;
}

/** Settings shared by the real server and the tests, so that tests check what really runs. */
export function configureApp(nest: INestApplication, config: AppConfig): void {
  const app = nest as NestExpressApplication;
  const csrf = app.get<Csrf>(CSRF);
  const sessions = app.get<Sessions>(SESSIONS);
  app.set('trust proxy', parseTrustProxy(config.TRUST_PROXY));
  app.set('query parser', 'simple');
  app.disable('x-powered-by');

  // The reference is always created here, so a caller cannot write its own text into the logs.
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.locals.traceId = randomUUID().slice(0, 13);
    response.setHeader('X-Trace-Id', response.locals.traceId);
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  app.use(cookieParser());
  // The health check must answer even when the database, and so the session store, does not.
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (request.path === '/api/v1/health') next();
    else sessions.middleware(request, response, next);
  });
  app.use((request: Request, _response: Response, next: NextFunction) => {
    csrf.check(request);
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
}
