import { type DynamicModule, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import type pg from 'pg';
import { APP_CONFIG, type AppConfig } from './config/config.js';
import { createDatabase, createPool, DATABASE, DATABASE_POOL } from './database/database.js';
import { HealthController } from './health/health.controller.js';
import { AttemptLimiter } from './limits/attempt-limiter.js';
import { createCsrf, CSRF } from './security/csrf.js';
import { createSessions, type Sessions, SESSIONS, sessionUserId } from './session/session.js';

/** Shared technical services. Contains no business rules. */
@Module({})
export class PlatformModule implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE_POOL) private readonly pool: pg.Pool,
    @Inject(SESSIONS) private readonly sessions: Sessions,
  ) {}

  static forConfig(config: AppConfig): DynamicModule {
    return {
      module: PlatformModule,
      global: true,
      controllers: [HealthController],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        { provide: DATABASE_POOL, useFactory: () => createPool(config) },
        { provide: DATABASE, useFactory: createDatabase, inject: [DATABASE_POOL] },
        {
          provide: CSRF,
          useFactory: () =>
            createCsrf(config.APP_SECRET, (request) =>
              sessionUserId(request) ? request.sessionID : 'visitor',
            ),
        },
        {
          provide: SESSIONS,
          useFactory: (pool: pg.Pool) => createSessions(config, pool),
          inject: [DATABASE_POOL],
        },
        AttemptLimiter,
      ],
      exports: [APP_CONFIG, DATABASE, DATABASE_POOL, CSRF, SESSIONS, AttemptLimiter],
    };
  }

  async onApplicationShutdown() {
    this.sessions.close();
    await this.pool.end();
  }
}
