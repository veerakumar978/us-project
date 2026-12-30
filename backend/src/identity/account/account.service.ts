import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';
import { permissionsOf, WORKSPACES, workspacePermission } from '../access/roles.js';

export const ONBOARDING_FINISHED = 4;

/** What the signed-in person's own screens need to know about their account. */
@Injectable()
export class AccountService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async summary(userId: string) {
    const account = await this.database
      .selectFrom('identity.users as u')
      .innerJoin('identity.user_profile as p', 'p.user_id', 'u.id')
      .innerJoin('identity.user_preference as s', 's.user_id', 'u.id')
      .select([
        'u.id',
        'u.email',
        'u.status',
        'u.is_demo',
        'u.verification_method',
        'p.display_name',
        's.workspace',
        's.onboarding_step',
      ])
      .where('u.id', '=', userId)
      .executeTakeFirst();
    if (!account) throw AppError.notSignedIn();
    const roles = await this.database
      .selectFrom('identity.user_role as ur')
      .innerJoin('identity.role as r', 'r.code', 'ur.role_code')
      .select(['r.code', 'r.name'])
      .where('ur.user_id', '=', userId)
      .orderBy('ur.assigned_at')
      .orderBy('r.name')
      .execute();
    const active = account.status === 'ACTIVE';
    const permissions = active ? permissionsOf(roles.map(({ code }) => code)) : new Set<string>();
    return {
      id: account.id,
      email: account.email,
      displayName: account.display_name,
      status: account.status,
      demoAccount: account.is_demo,
      verificationSimulated: account.verification_method === 'SIMULATED',
      roles,
      permissions: [...permissions],
      workspaces: WORKSPACES.filter((workspace) => permissions.has(workspacePermission(workspace))),
      workspace: account.workspace,
      onboardingStep:
        account.onboarding_step < ONBOARDING_FINISHED ? account.onboarding_step : null,
    };
  }
}
