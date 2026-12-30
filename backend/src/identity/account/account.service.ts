import { Inject, Injectable } from '@nestjs/common';
import {
  type Actor,
  AppError,
  DATABASE,
  type Database,
  recordAudit,
} from '../../platform/index.js';
import {
  permissionsOf,
  type RoleCode,
  SELF_SERVICE_ROLES,
  type Workspace,
  WORKSPACES,
  workspacePermission,
} from '../access/roles.js';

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
    const plan = await this.database
      .selectFrom('identity.user_plan')
      .select(['plan_type', 'allowed_modules'])
      .where('user_id', '=', userId)
      .executeTakeFirst();
    const allModules = ['connect', 'freelancing', 'learn', 'jobs', 'chat'];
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
      planType: plan?.plan_type ?? 'UNIVERSAL',
      allowedModules: plan?.allowed_modules ?? allModules,
    };
  }

  /** Steps are finished in order. Repeating an earlier step changes nothing. */
  async completeStep(userId: string, step: number) {
    await this.database
      .updateTable('identity.user_preference')
      .set({ onboarding_step: step + 1 })
      .where('user_id', '=', userId)
      .where('onboarding_step', '=', step)
      .execute();
    return this.summary(userId);
  }

  /** Adds a role to the same account. Only roles that need no approval are possible here. */
  async addRole(userId: string, role: RoleCode, traceId: string) {
    if (!SELF_SERVICE_ROLES.has(role)) {
      await recordAudit(this.database, {
        action: 'ACCESS_REFUSED',
        actorId: userId,
        detail: `ROLE:${role}`,
        traceId,
      });
      throw new AppError(403, 'ROLE_RESTRICTED', 'This role cannot be added here.');
    }
    await this.database.transaction().execute(async (transaction) => {
      const added = await transaction
        .insertInto('identity.user_role')
        .values({ user_id: userId, role_code: role, source: 'SELF_SERVICE' })
        .onConflict((conflict) => conflict.columns(['user_id', 'role_code']).doNothing())
        .returning('role_code')
        .executeTakeFirst();
      if (!added) return; // already held
      await recordAudit(transaction, {
        action: 'ROLE_ADDED',
        actorId: userId,
        detail: role,
        traceId,
      });
    });
    return this.summary(userId);
  }

  /** Remembers which view to show. It grants nothing: permissions come from the roles alone. */
  async openWorkspace(actor: Actor, workspace: Workspace, traceId: string) {
    if (!actor.permissions.has(workspacePermission(workspace))) {
      await recordAudit(this.database, {
        action: 'ACCESS_REFUSED',
        actorId: actor.userId,
        detail: `WORKSPACE:${workspace}`,
        traceId,
      });
      throw AppError.notAllowed();
    }
    await this.database.transaction().execute(async (transaction) => {
      await transaction
        .updateTable('identity.user_preference')
        .set({ workspace })
        .where('user_id', '=', actor.userId)
        .execute();
      await recordAudit(transaction, {
        action: 'WORKSPACE_CHANGED',
        actorId: actor.userId,
        detail: workspace,
        traceId,
      });
    });
    return this.summary(actor.userId);
  }
}
