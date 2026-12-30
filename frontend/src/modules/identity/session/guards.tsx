import { type Location, Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import type { Account } from '../../../shared/api/identity';
import { AccountContext } from './accountContext';
import { useSession } from './session';

/** Where a person belongs after signing in. Step 9 replaces the profile with the dashboard. */
function homeOf(account: Account, wanted?: string): string {
  if (account.status === 'PENDING_VERIFICATION') return '/verify';
  if (account.onboardingStep) return '/onboarding';
  return wanted ?? '/profile';
}

function Waiting({ session }: { session: ReturnType<typeof useSession> }) {
  if (!session.isError) return <Message tone="info" title="Loading…" />;
  return (
    <Message tone="error" title="The service is not available">
      <p>{session.error.message}</p>
      <div>
        <Button variant="secondary" onClick={() => void session.refetch()}>
          Try again
        </Button>
      </div>
    </Message>
  );
}

/**
 * Chooses which pages to show. This is convenience only: the server checks every request itself,
 * so changing this code in a browser gives access to nothing.
 */
export function ForSignedIn({ stage }: { stage: 'verified' | 'unverified' }) {
  const session = useSession();
  const location = useLocation();
  if (!session.data) return <Waiting session={session} />;
  const account = session.data.user;
  if (!account) return <Navigate to="/sign-in" replace state={{ from: location }} />;
  const pending = account.status === 'PENDING_VERIFICATION';
  if (pending !== (stage === 'unverified')) return <Navigate to={homeOf(account)} replace />;
  return (
    <AccountContext value={account}>
      <Outlet />
    </AccountContext>
  );
}

export function ForVisitors() {
  const session = useSession();
  const { state } = useLocation() as Location<{ from?: Location } | null>;
  if (!session.data) return <Waiting session={session} />;
  if (session.data.user) {
    // Only an address inside this application, remembered by the guard above.
    return <Navigate to={homeOf(session.data.user, state?.from?.pathname)} replace />;
  }
  return <Outlet />;
}
