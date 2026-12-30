import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  type Actor,
  type ActorResolver,
  APP_CONFIG,
  type AppConfig,
  DATABASE,
  type Database,
  sessionUserId,
} from '../../platform/index.js';
import { permissionsOf } from './roles.js';
import { isUsable } from './usable-account.js';

/** Reads the account and its roles on every request, so that a change applies at once. */
@Injectable()
export class SessionActorResolver implements ActorResolver {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async resolve(request: Request): Promise<Actor | null> {
    const userId = sessionUserId(request);
    if (!userId) return null;
    const rows = await this.database
      .selectFrom('identity.users as u')
      .leftJoin('identity.user_role as r', 'r.user_id', 'u.id')
      .select(['u.id', 'u.status', 'u.is_demo', 'u.verification_method', 'r.role_code'])
      .where('u.id', '=', userId)
      .execute();
    const account = rows[0];
    if (!account || !isUsable(this.config, account)) return null;
    const roles = rows.flatMap(({ role_code }) => role_code ?? []);
    // An unverified account has roles already, but may not use them yet.
    const permissions = permissionsOf(account.status === 'ACTIVE' ? roles : []);
    return { userId: account.id, status: account.status, permissions };
  }
}
