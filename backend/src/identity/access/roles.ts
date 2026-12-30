/** The only place that says what each role may do. Nothing else may check a role by name. */
export const PERMISSIONS = [
  'PROFILE_VIEW',
  'PROFILE_EDIT_OWN',
  'ROLE_ADD_SELF',
  'WORKSPACE_PROFESSIONAL',
  'WORKSPACE_FREELANCER',
  'WORKSPACE_CLIENT',
  'WORKSPACE_RECRUITER',
  'CONNECT_USE',
  'CONNECT_POST_WRITE',
  'FREELANCE_BROWSE',
  'FREELANCE_SERVICE_WRITE',
  'FREELANCE_PROPOSAL_WRITE',
  'FREELANCE_PROJECT_WRITE',
  'FREELANCE_HIRE',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  'PROFESSIONAL',
  'FREELANCER',
  'CLIENT',
  'LEARNER',
  'RECRUITER',
  'ADMINISTRATOR',
] as const;
export type RoleCode = (typeof ROLES)[number];

const ROLE_PERMISSIONS: Record<RoleCode, readonly Permission[]> = {
  PROFESSIONAL: [
    'PROFILE_VIEW',
    'PROFILE_EDIT_OWN',
    'ROLE_ADD_SELF',
    'WORKSPACE_PROFESSIONAL',
    'CONNECT_USE',
    'CONNECT_POST_WRITE',
    'FREELANCE_BROWSE',
  ],
  FREELANCER: ['WORKSPACE_FREELANCER', 'FREELANCE_SERVICE_WRITE', 'FREELANCE_PROPOSAL_WRITE'],
  CLIENT: ['WORKSPACE_CLIENT', 'FREELANCE_PROJECT_WRITE', 'FREELANCE_HIRE'],
  LEARNER: [], // personalises the experience only
  RECRUITER: ['WORKSPACE_RECRUITER'],
  ADMINISTRATOR: [], // waits for the client decision on administration (Q-17)
};

/** Roles that a person may add without approval. */
export const SELF_SERVICE_ROLES: ReadonlySet<RoleCode> = new Set([
  'FREELANCER',
  'CLIENT',
  'LEARNER',
]);

export const WORKSPACES = ['PROFESSIONAL', 'FREELANCER', 'CLIENT', 'RECRUITER'] as const;
export type Workspace = (typeof WORKSPACES)[number];
export const workspacePermission = (workspace: Workspace): Permission => `WORKSPACE_${workspace}`;

const isRole = (code: string): code is RoleCode => (ROLES as readonly string[]).includes(code);

export const permissionsOf = (roleCodes: readonly string[]): ReadonlySet<Permission> =>
  new Set(roleCodes.filter(isRole).flatMap((code) => ROLE_PERMISSIONS[code]));
