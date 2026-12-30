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
  'WORKSPACE_ADMIN',
  // U CAREER candidate permissions
  'CAREER_SELF_MANAGE',
  'CAREER_JOB_DISCOVER',
  'CAREER_APPLY_OWN',
  'CAREER_INVITATION_RESPOND',
  'CAREER_REPORT_SUBMIT',
  // U CAREER employer / recruiter permissions (always combined with career.employer_member checks)
  'CAREER_EMPLOYER_ACCESS',
  'CAREER_JOB_MANAGE',
  'CAREER_PIPELINE_MANAGE',
  'CAREER_INTERVIEW_MANAGE',
  'CAREER_ASSESSMENT_MANAGE',
  'CAREER_TALENT_DISCOVER',
  'CAREER_EMPLOYER_TEAM_MANAGE',
  // Platform administration permissions
  'ADMIN_VERIFICATION_MANAGE',
  'ADMIN_MODERATION_MANAGE',
  'ADMIN_ROLE_MANAGE',
  'ADMIN_AUDIT_VIEW',
  // U LEARN permissions
  'LEARN_STUDY',
  'LEARN_INSTRUCT',
  'LEARN_MENTOR',
  'LEARN_ORG_MANAGE',
  'LEARN_ADMIN_MANAGE',
  // U CHAT permissions
  'CHAT_USE',
  'CHAT_MODERATE',
  'CHAT_ADMIN',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = [
  'PROFESSIONAL',
  'FREELANCER',
  'CLIENT',
  'LEARNER',
  'RECRUITER',
  'ADMINISTRATOR',
  'INSTRUCTOR',
  'MENTOR',
  'ORG_ADMIN',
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
    'CAREER_SELF_MANAGE',
    'CAREER_JOB_DISCOVER',
    'CAREER_APPLY_OWN',
    'CAREER_INVITATION_RESPOND',
    'CAREER_REPORT_SUBMIT',
    'LEARN_STUDY',
    'CHAT_USE',
  ],
  FREELANCER: ['WORKSPACE_FREELANCER', 'FREELANCE_SERVICE_WRITE', 'FREELANCE_PROPOSAL_WRITE'],
  CLIENT: ['WORKSPACE_CLIENT', 'FREELANCE_PROJECT_WRITE', 'FREELANCE_HIRE'],
  LEARNER: [], // personalises the experience only
  RECRUITER: [
    'WORKSPACE_RECRUITER',
    'CAREER_EMPLOYER_ACCESS',
    'CAREER_JOB_MANAGE',
    'CAREER_PIPELINE_MANAGE',
    'CAREER_INTERVIEW_MANAGE',
    'CAREER_ASSESSMENT_MANAGE',
    'CAREER_TALENT_DISCOVER',
    'CAREER_EMPLOYER_TEAM_MANAGE',
  ],
  ADMINISTRATOR: [
    'WORKSPACE_ADMIN',
    'ADMIN_VERIFICATION_MANAGE',
    'ADMIN_MODERATION_MANAGE',
    'ADMIN_ROLE_MANAGE',
    'ADMIN_AUDIT_VIEW',
    'LEARN_ADMIN_MANAGE',
    'CHAT_MODERATE',
    'CHAT_ADMIN',
  ],
  INSTRUCTOR: ['LEARN_INSTRUCT'],
  MENTOR: ['LEARN_MENTOR'],
  ORG_ADMIN: ['LEARN_ORG_MANAGE'],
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
