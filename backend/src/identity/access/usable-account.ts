import type { AccountStatus, AppConfig } from '../../platform/index.js';

/**
 * Whether an account may be used here at all. With demo mode off, demo accounts and accounts whose
 * verification was only simulated are refused, so they can never work outside a demonstration.
 */
export function isUsable(
  config: AppConfig,
  account: { status: AccountStatus; is_demo: boolean; verification_method: string | null },
): boolean {
  if (account.status !== 'ACTIVE' && account.status !== 'PENDING_VERIFICATION') return false;
  return config.DEMO_MODE || (!account.is_demo && account.verification_method !== 'SIMULATED');
}
