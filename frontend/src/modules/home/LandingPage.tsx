import { ButtonLink } from '../../design-system/ButtonLink';
import { Actions, Page, Panel } from '../../design-system/Page';
import { useSession } from '../identity';
import styles from './LandingPage.module.css';

const MODULES = [
  ['U Connect', 'Build a professional network and share what you know.'],
  ['U Freelancing', 'Find projects, or people to do them.'],
  ['U Learn', 'Discover courses, books and videos.'],
  ['Unified Job Dashboard', 'Search jobs and follow your applications.'],
  ['U Chat', 'Talk with the people you work with.'],
] as const;

/** PG-PUB-01. */
export function LandingPage() {
  const user = useSession().data?.user;
  return (
    <Page title="Welcome" heading="One account for your whole working life">
      <p>Connect, find work, learn, apply and talk, with one profile that you fill in once.</p>
      <Actions>
        {user ? (
          <ButtonLink to="/profile">Go to my profile</ButtonLink>
        ) : (
          <>
            <ButtonLink to="/register">Create account</ButtonLink>
            <ButtonLink variant="secondary" to="/sign-in">
              Sign in
            </ButtonLink>
          </>
        )}
      </Actions>
      <Panel title="What is planned">
        <p>Accounts and profiles work today. These five parts come next.</p>
        <dl className={styles.modules}>
          {MODULES.map(([name, meaning]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </Page>
  );
}
