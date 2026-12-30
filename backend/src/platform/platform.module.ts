import { type DynamicModule, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import type pg from 'pg';
import { APP_CONFIG, type AppConfig } from './config/config.js';
import { createDatabase, createPool, DATABASE, DATABASE_POOL } from './database/database.js';
import { HealthController } from './health/health.controller.js';
import { createCsrf, CSRF } from './security/csrf.js';

/** Shared technical services. Contains no business rules. */
@Module({})
export class PlatformModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_POOL) private readonly pool: pg.Pool) {}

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
          useFactory: () => createCsrf(config.APP_SECRET, () => 'visitor'),
        },
      ],
      exports: [APP_CONFIG, DATABASE, DATABASE_POOL, CSRF],
    };
  }

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
