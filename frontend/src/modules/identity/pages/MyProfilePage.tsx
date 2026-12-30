import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { Button } from '../../../design-system/Button';
import { ButtonLink } from '../../../design-system/ButtonLink';
import { Message } from '../../../design-system/Message';
import { Actions, Page } from '../../../design-system/Page';
import page from '../../../design-system/Page.module.css';
import { ProfileView } from '../components/ProfileView';
import { useAccount } from '../session/accountContext';
import { ownProfileQuery } from '../session/session';

/** PG-COM-02. The person's own profile, as others see it, plus hints for what is missing. */
export function MyProfilePage() {
  const account = useAccount();
  const profile = useQuery(ownProfileQuery);
  const { state } = useLocation() as { state: { saved?: boolean } | null };
  if (!profile.data) {
    return (
      <Page title="My profile">
        {profile.isError ? (
          <Message tone="error" title="Your profile could not be loaded">
            <p>{profile.error.message}</p>
            <div>
              <Button variant="secondary" onClick={() => void profile.refetch()}>
                Try again
              </Button>
            </div>
          </Message>
        ) : (
          <Message tone="info" title="Loading your profile…" />
        )}
      </Page>
    );
  }
  return (
    <div className={page.page}>
      <title>My profile – Unified Platform</title>
      {state?.saved && <Message tone="success" title="Your profile is saved" />}
      {account.onboardingStep && (
        <Message tone="info" title="Your profile is not finished">
          <p>
            <Link to="/onboarding">Continue setting up your profile</Link>
          </p>
        </Message>
      )}
      <ProfileView profile={profile.data} own>
        <Actions>
          <ButtonLink to="/profile/edit">Edit profile</ButtonLink>
        </Actions>
      </ProfileView>
    </div>
  );
}
