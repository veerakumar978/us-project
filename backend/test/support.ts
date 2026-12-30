import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { DynamicModule, INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import pg from 'pg';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.js';
import { type AppConfig, loadConfig } from '../src/platform/index.js';
import { ownerConnection } from '../src/platform/database/migrate.js';

export interface TestServer {
  app: INestApplication;
  url: string;
  close(): Promise<void>;
}

export async function startServer(
  options: {
    change?: (module: DynamicModule) => void;
    beforeConfigure?: (app: INestApplication) => void;
    config?: Partial<AppConfig>;
  } = {},
): Promise<TestServer> {
  const config = { ...loadConfig(), ...options.config };
  const module = AppModule.forConfig(config);
  options.change?.(module);
  const app = await NestFactory.create(module, { bodyParser: false, logger: false });
  options.beforeConfigure?.(app);
  configureApp(app, config);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, url: `http://127.0.0.1:${port}/api/v1`, close: () => app.close() };
}

/** Removes what tests created. Refuses any database that is not for tests. */
export async function clearAccounts(): Promise<void> {
  const database = loadConfig().DB_NAME;
  if (!database.endsWith('_test')) throw new Error('Only a test database may be cleared.');
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query(
      'truncate identity.users, platform.session, platform.rate_limit_attempt, platform.audit_event cascade',
    );
  } finally {
    await client.end();
  }
}
