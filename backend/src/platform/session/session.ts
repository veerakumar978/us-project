import connectPgSimple from 'connect-pg-simple';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import session from 'express-session';
import type pg from 'pg';
import type { AppConfig } from '../config/config.js';

declare module 'express-session' {
  interface SessionData {
    userId: string;
    /** When the person signed in. Limits the total length, however active the session is. */
    startedAt: number;
  }
}

export const SESSIONS = Symbol('SESSIONS');
export type Sessions = ReturnType<typeof createSessions>;

const regenerate = (request: Request) =>
  new Promise<void>((resolve, reject) => {
    request.session.regenerate((error: unknown) => (error ? reject(error as Error) : resolve()));
  });

/** Sessions live in the database. The browser holds only a random signed ID it cannot read. */
export function createSessions(config: AppConfig, pool: pg.Pool) {
  const Store = connectPgSimple(session);
  const store = new Store({
    pool,
    schemaName: 'platform',
    tableName: 'session',
    createTableIfMissing: false,
    errorLog: () => {}, // failures already reach the error filter
  });
  const load = session({
    name: '__Host-sid',
    secret: config.APP_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: config.SESSION_IDLE_MINUTES * 60_000,
    },
  });
  const longest = config.SESSION_MAX_HOURS * 3_600_000;

  const endOldSession = async (request: Request) => {
    const { userId, startedAt } = request.session;
    if (userId && (!startedAt || Date.now() - startedAt > longest)) await regenerate(request);
  };

  const middleware: RequestHandler = (request: Request, response: Response, next: NextFunction) => {
    load(request, response, (error?: unknown) => {
      if (error) next(error);
      else endOldSession(request).then(() => next(), next);
    });
  };

  return {
    middleware,
    /** A new ID at sign-in makes an ID that somebody else planted or copied earlier useless. */
    async begin(request: Request, userId: string) {
      await regenerate(request);
      request.session.userId = userId;
      request.session.startedAt = Date.now();
    },
    /** Deletes the session on the server, so that a copied cookie also stops working. */
    end: regenerate,
    close: () => store.close(),
  };
}

export const sessionUserId = (request: Request) => request.session?.userId;
