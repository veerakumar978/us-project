import { Logger } from '@nestjs/common';
import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';
import type { AppConfig } from '../config/config.js';
import type { DatabaseTables } from './tables.js';

export type Database = Kysely<DatabaseTables>;
export const DATABASE = Symbol('DATABASE');
export const DATABASE_POOL = Symbol('DATABASE_POOL');

export function createPool(config: AppConfig): pg.Pool {
  const pool = new pg.Pool({
    host: config.DB_HOST,
    port: config.DB_PORT,
    database: config.DB_NAME,
    user: config.DB_APP_USER,
    password: config.DB_APP_PASSWORD,
    ssl: config.DB_TLS ? { rejectUnauthorized: true } : undefined,
    max: 10,
    connectionTimeoutMillis: 3000,
    statement_timeout: 10_000,
  });
  // Without a listener, losing an idle connection would stop the whole application.
  pool.on('error', (error) => new Logger('Database').warn(`Connection lost: ${error.message}`));
  return pool;
}

export const createDatabase = (pool: pg.Pool): Database =>
  new Kysely<DatabaseTables>({ dialect: new PostgresDialect({ pool }) });
