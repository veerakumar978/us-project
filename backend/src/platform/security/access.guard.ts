import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { recordAudit } from '../audit/audit.js';
import { DATABASE, type Database } from '../database/database.js';
import { AppError } from '../errors/app-error.js';
import {
  ACCESS_RULE,
  type AccessRule,
  ACTOR_RESOLVER,
  type ActorResolver,
  rememberActor,
} from './access.js';

const MODULE_PREFIX_MAP: [string, string][] = [
  ['/api/v1/connect', 'connect'],
  ['/api/v1/freelance', 'freelancing'],
  ['/api/v1/learn', 'learn'],
  ['/api/v1/career', 'jobs'],
  ['/api/v1/chat', 'chat'],
];

/** Runs before every endpoint. An endpoint without a rule is refused, so none is open by mistake. */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ACTOR_RESOLVER) private readonly resolver: ActorResolver,
    @Inject(DATABASE) private readonly database: Database,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rule = this.reflector.getAllAndOverride<AccessRule | undefined>(ACCESS_RULE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (rule?.kind === 'public') return true;

    const request = context.switchToHttp().getRequest<Request>();
    const actor = await this.resolver.resolve(request);
    if (!actor) throw AppError.notSignedIn();
    rememberActor(request, actor);
    if (rule?.kind === 'signed-in') return true;

    if (actor.status !== 'ACTIVE') {
      throw new AppError(403, 'VERIFICATION_REQUIRED', 'Verify your account to continue.');
    }
    const reqPath = request.path || request.originalUrl || '';
    const moduleMatch = MODULE_PREFIX_MAP.find(
      ([prefix]) => reqPath === prefix || reqPath.startsWith(`${prefix}/`),
    );
    if (moduleMatch) {
      const plan = await this.database
        .selectFrom('identity.user_plan')
        .select(['plan_type', 'allowed_modules'])
        .where('user_id', '=', actor.userId)
        .executeTakeFirst();
      if (plan?.plan_type === 'INDIVIDUAL' && !plan.allowed_modules.includes(moduleMatch[1])) {
        throw new AppError(
          403,
          'MODULE_LOCKED',
          'This module is locked on your current plan. Purchase Universal Access ($10) to unlock all modules.',
        );
      }
    }
    if (rule?.kind !== 'permission' || !actor.permissions.has(rule.permission)) {
      await recordAudit(this.database, {
        action: 'ACCESS_REFUSED',
        actorId: actor.userId,
        detail: rule?.kind === 'permission' ? rule.permission : undefined,
        traceId: String(context.switchToHttp().getResponse<Response>().locals.traceId),
      });
      throw AppError.notAllowed();
    }
    return true;
  }
}
