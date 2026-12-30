import { randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import {
  APP_CONFIG,
  type AppConfig,
  AppError,
  DATABASE,
  type Database,
  keyedHash,
  recordAudit,
  sameHash,
} from '../../platform/index.js';

const MINUTES = 15;
const MOST_ATTEMPTS = 5;

/**
 * SIMULATED verification. Nothing is sent: the code goes straight back to the same person's screen,
 * so it proves nothing about the email address. A real provider would replace this class.
 */
@Injectable()
export class DemoVerification {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  requireAvailable() {
    if (this.config.DEMO_MODE) return;
    throw new AppError(503, 'VERIFICATION_UNAVAILABLE', 'Registration is not open yet.');
  }

  /** Replaces any earlier code. */
  async issue(database: Database, userId: string) {
    this.requireAvailable();
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const values = {
      code_hash: this.hash(userId, code),
      attempts: 0,
      expires_at: new Date(Date.now() + MINUTES * 60_000),
    };
    await database
      .insertInto('identity.verification_code')
      .values({ user_id: userId, ...values })
      .onConflict((conflict) => conflict.column('user_id').doUpdateSet(values))
      .execute();
    return { simulated: true as const, code, expiresAt: values.expires_at.toISOString() };
  }

  async verify(userId: string, code: string, traceId: string): Promise<void> {
    this.requireAvailable();
    // One statement counts the attempt and reads the code, so parallel guesses are all counted.
    const issued = await this.database
      .updateTable('identity.verification_code')
      .set((eb) => ({ attempts: eb('attempts', '+', 1) }))
      .where('user_id', '=', userId)
      .where('attempts', '<', MOST_ATTEMPTS)
      .where('expires_at', '>', sql<Date>`now()`)
      .returning('code_hash')
      .executeTakeFirst();
    if (!issued) {
      throw new AppError(400, 'CODE_EXPIRED', 'This code can no longer be used. Get a new one.');
    }
    if (!sameHash(issued.code_hash, this.hash(userId, code))) {
      await recordAudit(this.database, { action: 'VERIFICATION_FAILED', actorId: userId, traceId });
      throw new AppError(400, 'CODE_INCORRECT', 'That code is not correct.', [
        { field: 'code', message: 'That code is not correct. Check it and try again.' },
      ]);
    }
    await this.database.transaction().execute(async (transaction) => {
      await transaction
        .deleteFrom('identity.verification_code')
        .where('user_id', '=', userId)
        .execute();
      const changed = await transaction
        .updateTable('identity.users')
        .set({ status: 'ACTIVE', verified_at: new Date(), verification_method: 'SIMULATED' })
        .where('id', '=', userId)
        .where('status', '=', 'PENDING_VERIFICATION')
        .returning('id')
        .executeTakeFirst();
      if (!changed)
        throw new AppError(409, 'ALREADY_VERIFIED', 'This account is already verified.');
      await recordAudit(transaction, {
        action: 'ACCOUNT_VERIFIED',
        actorId: userId,
        detail: 'SIMULATED',
        traceId,
      });
    });
  }

  private hash(userId: string, code: string) {
    return keyedHash(this.config.APP_SECRET, 'verification-code', userId, code);
  }
}
