/** The only file other modules may import from identity. */
export { type Permission, ROLES, type RoleCode } from './access/roles.js';
export { SessionActorResolver } from './access/session-actor.js';
export { IdentityModule } from './identity.module.js';
export { type PublicPersonSummary, PublicProfileDirectory } from './profile/directory.service.js';
