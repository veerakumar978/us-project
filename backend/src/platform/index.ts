/** The only file other modules may import from the platform. */
export { type AuditEvent, recordAudit } from './audit/audit.js';
export { APP_CONFIG, type AppConfig, loadConfig } from './config/config.js';
export { DATABASE, DATABASE_POOL, type Database } from './database/database.js';
export { ownerConnection } from './database/migrate.js';
export { AppError } from './errors/app-error.js';
export { ErrorFilter } from './errors/error.filter.js';
export { ZodPipe } from './errors/zod.pipe.js';
export { FallbackModule } from './http/fallback.controller.js';
export { AttemptLimiter, type Limit } from './limits/attempt-limiter.js';
export { PlatformModule } from './platform.module.js';
export { AccessGuard } from './security/access.guard.js';
export * from './security/access.js';
export { CSRF, type Csrf } from './security/csrf.js';
export { keyedHash, sameHash } from './security/keyed-hash.js';
export { type Sessions, SESSIONS, sessionUserId } from './session/session.js';
