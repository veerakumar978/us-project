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
