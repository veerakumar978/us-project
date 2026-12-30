import { createContext, use } from 'react';
import type { Account } from '../../../shared/api/identity';

export const AccountContext = createContext<Account | null>(null);

/**
 * The signed-in person, handed down by the page guard. When a session ends, the guard changes first
 * and removes the page, so a page never has to handle a missing account.
 */
export function useAccount(): Account {
  const account = use(AccountContext);
  if (!account) throw new Error('Place this page inside ForSignedIn.');
  return account;
}
