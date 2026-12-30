import { z } from 'zod';
import { ROLES, WORKSPACES } from '../access/roles.js';

export const roleChoice = z.strictObject({ role: z.enum(ROLES, 'Choose a role from the list.') });
export const workspaceChoice = z.strictObject({
  workspace: z.enum(WORKSPACES, 'Choose a workspace from the list.'),
});
export const onboardingProgress = z.strictObject({ completedStep: z.int().min(1).max(3) });
