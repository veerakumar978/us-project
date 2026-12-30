import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  AppError,
  AttemptLimiter,
  DATABASE,
  type Database,
  recordAudit,
  type Sessions,
  SESSIONS,
} from '../../platform/index.js';
import { hashPassword, weakness } from './passwords.js';
import type { Registration } from './requests.js';
import { DemoVerification } from './verification.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(SESSIONS) private readonly sessions: Sessions,
    @Inject(AttemptLimiter) private readonly limiter: AttemptLimiter,
    @Inject(DemoVerification) private readonly verification: DemoVerification,
  ) {}

  /** Creates one unverified account and signs the person in with limited access. */
  async register(request: Request, input: Registration, traceId: string) {
    this.verification.requireAvailable();
    const weak = weakness(input.password, input);
    if (weak) throw AppError.invalid([{ field: 'password', message: weak }]);
    await this.limiter.take([{ key: ['register', request.ip ?? ''], most: 20, minutes: 60 }]);

    const passwordHash = await hashPassword(input.password);
    const created = await this.database.transaction().execute(async (transaction) => {
      const user = await transaction
        .insertInto('identity.users')
        .values({ email: input.email })
        .onConflict((conflict) => conflict.column('email').doNothing())
        .returning('id')
        .executeTakeFirst();
      // This reveals that the email is used. Accepted for the demonstration with invented people.
      if (!user) {
        throw new AppError(
          409,
          'EMAIL_IN_USE',
          'An account already uses this email. Sign in instead.',
        );
      }
      const user_id = user.id;
      await transaction
        .insertInto('identity.credential')
        .values({ user_id, password_hash: passwordHash })
        .execute();
      await transaction
        .insertInto('identity.user_profile')
        .values({ user_id, display_name: input.displayName })
        .execute();
      await transaction
        .insertInto('identity.user_role')
        .values({ user_id, role_code: 'PROFESSIONAL', source: 'REGISTRATION' })
        .execute();
      await transaction.insertInto('identity.user_preference').values({ user_id }).execute();
      await recordAudit(transaction, { action: 'ACCOUNT_REGISTERED', actorId: user_id, traceId });
      return { userId: user_id, code: await this.verification.issue(transaction, user_id) };
    });
    await this.sessions.begin(request, created.userId);
    return created;
  }

  async verify(request: Request, userId: string, code: string, traceId: string) {
    await this.verification.verify(userId, code, traceId);
    // The account can now do more, so the session gets a new ID.
    await this.sessions.begin(request, userId);
  }

  async newCode(userId: string, traceId: string) {
    await this.limiter.take([{ key: ['new-code', userId], most: 10, minutes: 60 }]);
    return this.database.transaction().execute(async (transaction) => {
      const code = await this.verification.issue(transaction, userId);
      await recordAudit(transaction, {
        action: 'VERIFICATION_CODE_ISSUED',
        actorId: userId,
        detail: 'SIMULATED',
        traceId,
      });
      return code;
    });
  }
}
