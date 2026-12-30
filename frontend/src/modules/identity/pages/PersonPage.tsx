import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import { Page } from '../../../design-system/Page';
import page from '../../../design-system/Page.module.css';
import { ApiError } from '../../../shared/api/client';
import { getPerson } from '../../../shared/api/identity';
import { ProfileView } from '../components/ProfileView';
import { useAccount } from '../session/accountContext';

/** PG-CON-03. Another person's profile. Connect and Message arrive with their modules. */
export function PersonPage() {
  const { id = '' } = useParams();
  const account = useAccount();
  const person = useQuery({
    queryKey: ['private', 'person', id],
    queryFn: ({ signal }) => getPerson(id, signal),
    enabled: id !== account.id,
  });
  if (id === account.id) return <Navigate to="/profile" replace />;
  if (person.data) {
    return (
      <div className={page.page}>
        <title>{`${person.data.displayName} – Unified Platform`}</title>
        <ProfileView profile={person.data} />
      </div>
    );
  }
  if (person.error instanceof ApiError && person.error.status === 404) {
    return (
      <Page title="This profile is not available">
        <p>It may have been removed, or you may not have access.</p>
      </Page>
    );
  }
  return (
    <Page title="Profile">
      {person.isError ? (
        <Message tone="error" title="This profile could not be loaded">
          <p>{person.error.message}</p>
          <div>
            <Button variant="secondary" onClick={() => void person.refetch()}>
              Try again
            </Button>
          </div>
        </Message>
      ) : (
        <Message tone="info" title="Loading profile…" />
      )}
    </Page>
  );
}
