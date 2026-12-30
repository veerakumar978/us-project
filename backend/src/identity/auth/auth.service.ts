import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  APP_CONFIG,
  type AppConfig,
  AppError,
  AttemptLimiter,
  DATABASE,
  type Database,
  recordAudit,
  type Sessions,
  SESSIONS,
} from '../../platform/index.js';
import { isUsable } from '../access/usable-account.js';
import { checkPassword, hashPassword, weakness } from './passwords.js';
import type { Registration, SignIn } from './requests.js';
import { DemoVerification } from './verification.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(SESSIONS) private readonly sessions: Sessions,
    @Inject(AttemptLimiter) private readonly limiter: AttemptLimiter,
    @Inject(DemoVerification) private readonly verification: DemoVerification,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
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

  async signIn(request: Request, { email, password }: SignIn, traceId: string): Promise<string> {
    const ip = request.ip ?? '';
    const forgetAttempt = await this.limiter.take([
      { key: ['sign-in', email, ip], most: 5, minutes: 15 },
      { key: ['sign-in-email', email], most: 20, minutes: 15 },
      { key: ['sign-in-address', ip], most: 50, minutes: 15 },
    ]);
    const account = await this.database
      .selectFrom('identity.users as u')
      .innerJoin('identity.credential as c', 'c.user_id', 'u.id')
      .select(['u.id', 'u.status', 'u.is_demo', 'u.verification_method', 'c.password_hash'])
      .where('u.email', '=', email)
      .executeTakeFirst();
    const correct = await checkPassword(account?.password_hash, password);
    if (!account || !correct) {
      await recordAudit(this.database, {
        action: 'SIGN_IN_FAILED',
        actorId: account?.id ?? null,
        traceId,
      });
      throw new AppError(401, 'SIGN_IN_FAILED', 'The email or password is not correct.');
    }
    await forgetAttempt();
    if (!isUsable(this.config, account)) {
      await recordAudit(this.database, {
        action: 'SIGN_IN_REFUSED',
        actorId: account.id,
        detail: account.status,
        traceId,
      });
      throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'This account is not available.');
    }
    await recordAudit(this.database, { action: 'SIGNED_IN', actorId: account.id, traceId });
    await this.sessions.begin(request, account.id);
    return account.id;
  }

  async signOut(request: Request, userId: string, traceId: string) {
    await this.sessions.end(request);
    await recordAudit(this.database, { action: 'SIGNED_OUT', actorId: userId, traceId });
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
