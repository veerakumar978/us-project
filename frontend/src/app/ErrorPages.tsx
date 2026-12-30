import { Link } from 'react-router';
import { Button } from '../design-system/Button';
import { AlertIcon, InfoIcon } from '../design-system/Icons';
import { Message } from '../design-system/Message';
import { Page, Panel } from '../design-system/Page';
import styles from './ErrorPages.module.css';

export function NotFoundPage() {
  return (
    <Page title="Page not available" heading="This page is not available" narrow>
      <Panel className={styles.card}>
        <span className={styles.icon}>
          <InfoIcon width={24} height={24} />
        </span>
        <p className={styles.copy}>It may have been removed, or you may not have access.</p>
        <p>
          <Link to="/" className={styles.homeLink}>
            Go to the start page
          </Link>
        </p>
      </Panel>
    </Page>
  );
}

/** Shown when a page fails while it is being displayed. */
export function CrashPage() {
  return (
    <main className={styles.crash}>
      <Message tone="error" title="This page stopped working">
        <span className={styles.crashIcon}>
          <AlertIcon width={20} height={20} />
        </span>
        <p>Reload to try again. If it keeps happening, tell the project team.</p>
        <div>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        </div>
      </Message>
    </main>
  );
}
