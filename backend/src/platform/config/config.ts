import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const settings = z.object({
  APP_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).default(8080),
  /** Which proxy may tell us the visitor's address and that the visit used HTTPS. */
  TRUST_PROXY: z.string().default('loopback'),
  APP_SECRET: z.string().min(32),
  /** Demo accounts and simulated verification. Never available in production. */
  DEMO_MODE: z.stringbool().default(false),
  SESSION_IDLE_MINUTES: z.coerce.number().positive().default(30),
  SESSION_MAX_HOURS: z.coerce.number().positive().default(8),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int(),
  DB_NAME: z.string().min(1),
  DB_TEST_NAME: z.string().endsWith('_test').optional(),
  DB_APP_USER: z.string().min(1),
  DB_APP_PASSWORD: z.string().min(1),
  DB_TLS: z.stringbool().default(false),
});

export type AppConfig = z.infer<typeof settings>;
export const APP_CONFIG = Symbol('APP_CONFIG');

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));

/** Real environment variables win over backend/.env, which is for local work only. */
export function loadLocalEnvFile(): void {
  if (process.env.APP_ENV !== 'production' && existsSync(envFile)) process.loadEnvFile(envFile);
}

export function loadConfig(): AppConfig {
  loadLocalEnvFile();
  const result = settings.safeParse(process.env);
  if (!result.success) {
    // Names only. Values could be secrets.
    const names = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Check these settings: ${names}. See backend/.env.example.`);
  }
  const config = result.data;
  if (config.APP_ENV === 'production' && config.DEMO_MODE) {
    throw new Error('DEMO_MODE must be off in production.');
  }
  if (config.APP_ENV === 'test') {
    if (!config.DB_TEST_NAME) throw new Error('Tests need DB_TEST_NAME.');
    config.DB_NAME = config.DB_TEST_NAME;
  }
  return config;
}
