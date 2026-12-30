import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import { z } from 'zod';
import { loadLocalEnvFile } from '../config/config.js';

const ownerSettings = z.object({
  DB_HOST: z.string(),
  DB_PORT: z.coerce.number(),
  DB_OWNER_USER: z.string(),
  DB_OWNER_PASSWORD: z.string(),
  DB_TLS: z.stringbool().default(false),
});

/** The owner account changes the database structure. The running application never uses it. */
export function ownerConnection(database: string) {
  loadLocalEnvFile();
  const env = ownerSettings.parse(process.env);
  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    database,
    user: env.DB_OWNER_USER,
    password: env.DB_OWNER_PASSWORD,
    ssl: env.DB_TLS ? { rejectUnauthorized: true } : undefined,
  };
}

export async function migrate(database: string): Promise<string[]> {
  const applied = await runner({
    databaseUrl: ownerConnection(database),
    dir: fileURLToPath(new URL('../../../migrations', import.meta.url)),
    direction: 'up',
    migrationsTable: 'schema_migration',
    singleTransaction: true,
    log: () => {},
  });
  return applied.map((migration) => migration.name);
}
