import type { RoleCode, Workspace } from '../../../shared/api/identity';

/** Roles that people may add themselves. The server decides; this list only explains them. */
export const SELF_SERVICE: { code: RoleCode; name: string; meaning: string }[] = [
  { code: 'FREELANCER', name: 'Freelancer', meaning: 'Offer your services on projects.' },
  { code: 'CLIENT', name: 'Client', meaning: 'Post projects and hire freelancers.' },
  { code: 'LEARNER', name: 'Learner', meaning: 'Put learning first in your suggestions.' },
];

export const WORKSPACE_NAMES: Record<Workspace, string> = {
  PROFESSIONAL: 'Professional',
  FREELANCER: 'Freelancer',
  CLIENT: 'Client',
  RECRUITER: 'Recruiter',
};
