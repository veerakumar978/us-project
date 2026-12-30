import { SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export type AccountStatus =
  'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'DELETED';

/** The person making a request, read from the database for every request. */
export interface Actor {
  userId: string;
  status: AccountStatus;
  permissions: ReadonlySet<string>;
}

/** Supplied by the identity module, so that the platform does not depend on it. */
export interface ActorResolver {
  resolve(request: Request): Promise<Actor | null>;
}
export const ACTOR_RESOLVER = Symbol('ACTOR_RESOLVER');

export type AccessRule =
  { kind: 'public' } | { kind: 'signed-in' } | { kind: 'permission'; permission: string };

export const ACCESS_RULE = 'access-rule';

/** Anyone may call this. */
export const Public = () => SetMetadata(ACCESS_RULE, { kind: 'public' } satisfies AccessRule);

/** Any signed-in account, including one that is not verified yet. */
export const SignedIn = () => SetMetadata(ACCESS_RULE, { kind: 'signed-in' } satisfies AccessRule);

/** An active account that has this permission. */
export const RequirePermission = (permission: string) =>
  SetMetadata(ACCESS_RULE, { kind: 'permission', permission } satisfies AccessRule);

const actors = new WeakMap<Request, Actor>();
export const rememberActor = (request: Request, actor: Actor) => actors.set(request, actor);
export const actorOf = (request: Request) => actors.get(request);
