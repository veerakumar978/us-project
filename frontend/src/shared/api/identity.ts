import { apiRequest, setCsrfToken } from './client';

export type RoleCode =
  | 'PROFESSIONAL'
  | 'FREELANCER'
  | 'CLIENT'
  | 'LEARNER'
  | 'RECRUITER'
  | 'ADMINISTRATOR'
  | 'INSTRUCTOR'
  | 'MENTOR'
  | 'ORG_ADMIN';
export type Workspace = 'PROFESSIONAL' | 'FREELANCER' | 'CLIENT' | 'RECRUITER';

export interface Role {
  code: RoleCode;
  name: string;
}

export type PlanModuleId = 'connect' | 'freelancing' | 'learn' | 'jobs' | 'chat';

export interface Account {
  id: string;
  email: string;
  displayName: string;
  status: 'PENDING_VERIFICATION' | 'ACTIVE';
  demoAccount: boolean;
  verificationSimulated: boolean;
  roles: Role[];
  permissions: string[];
  workspaces: Workspace[];
  workspace: Workspace;
  /** Null when onboarding is finished. */
  onboardingStep: 1 | 2 | 3 | null;
  planType?: 'UNIVERSAL' | 'INDIVIDUAL';
  allowedModules?: PlanModuleId[];
}

export function hasModuleAccess(account: Account | null | undefined, mod: PlanModuleId): boolean {
  if (!account) return false;
  if (!account.allowedModules || account.planType !== 'INDIVIDUAL') return true;
  return account.allowedModules.includes(mod);
}

export interface PlanCheckoutResult {
  userId: string;
  email: string;
  password: string;
  planType: 'UNIVERSAL' | 'INDIVIDUAL';
  allowedModules: PlanModuleId[];
  priceCents: number;
  priceLabel: string;
  simulated: true;
}

export interface Session {
  user: Account | null;
  demoMode: boolean;
}

export interface DemoCode {
  simulated: true;
  code: string;
  expiresAt: string;
}

export interface Choice {
  id: number;
  name: string;
}

export interface Profile {
  displayName: string;
  headline: string | null;
  summary: string | null;
  city: string | null;
  state: string | null;
  skills: Choice[];
  interests: Choice[];
  roles: Role[];
  demoAccount: boolean;
}
export type OwnProfile = Profile & { version: number };
export type PersonProfile = Profile & { id: string };

export interface ProfileChange {
  version: number;
  displayName?: string;
  headline?: string;
  summary?: string;
  city?: string;
  state?: string;
  skillIds?: number[];
  interestIds?: number[];
}

export async function getSession(signal?: AbortSignal): Promise<Session> {
  const { csrfToken, user, demoMode } = await apiRequest<Session & { csrfToken: string }>(
    '/auth/session',
    { signal },
  );
  setCsrfToken(csrfToken);
  return { user, demoMode };
}

/** These change the session, so the old token stops working. */
async function changeSession<T>(path: string, body?: unknown): Promise<T> {
  const answer = await apiRequest<T>(path, { method: 'POST', body });
  setCsrfToken(undefined);
  return answer;
}

export const register = (body: { displayName: string; email: string; password: string }) =>
  changeSession<{ user: Account; verification: DemoCode }>('/auth/register', body);
export const signIn = (body: { email: string; password: string }) =>
  changeSession<{ user: Account }>('/auth/login', body);
export const verifyCode = (code: string) =>
  changeSession<{ user: Account }>('/auth/verify', { code });
export const signOut = () => changeSession<undefined>('/auth/logout');

export const getNewCode = () =>
  apiRequest<{ verification: DemoCode }>('/auth/verification-code', { method: 'POST' });

export const getOwnProfile = (signal?: AbortSignal) =>
  apiRequest<OwnProfile>('/me/profile', { signal });
export const saveProfile = (change: ProfileChange) =>
  apiRequest<OwnProfile>('/me/profile', { method: 'PATCH', body: change });
export const getPerson = (id: string, signal?: AbortSignal) =>
  apiRequest<PersonProfile>(`/users/${encodeURIComponent(id)}`, { signal });

export const completeOnboardingStep = (completedStep: number) =>
  apiRequest<Account>('/me/onboarding', { method: 'PUT', body: { completedStep } });
export const addRole = (role: RoleCode) =>
  apiRequest<Account>('/me/roles', { method: 'POST', body: { role } });
export const openWorkspace = (workspace: Workspace) =>
  apiRequest<Account>('/me/workspace', { method: 'PUT', body: { workspace } });

export const checkoutPlan = (body: {
  planType: 'UNIVERSAL' | 'INDIVIDUAL';
  modules?: PlanModuleId[];
}) => apiRequest<PlanCheckoutResult>('/plans/checkout', { method: 'POST', body });

const list = <T>(name: string) =>
  apiRequest<{ items: T[] }>(`/reference/${name}`).then(({ items }) => items);
export const getSkills = () => list<Choice>('skills');
export const getInterests = () => list<Choice>('interests');
export const getStates = () => list<{ code: string; name: string }>('states');
