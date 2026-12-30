import { useQuery } from '@tanstack/react-query';
import { Button } from '../../design-system/Button';
import { ActivityIcon } from '../../design-system/Icons';
import { Message } from '../../design-system/Message';
import { Page, Panel } from '../../design-system/Page';
import { getHealth, type Health } from '../../shared/api/health';
import styles from './SystemStatusPage.module.css';

/** For the project team. It proves that browser, API and database are connected. */
export function SystemStatusPage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    staleTime: 0,
  });

  return (
    <Page
      title="System status"
      eyebrow={
        <>
          <ActivityIcon width={16} height={16} />
          Live telemetry
        </>
      }
    >
      <p className={styles.lead}>Shows whether the parts of the platform can reach each other.</p>
      <Panel>
        {health.isPending && <Message tone="info" title="Checking the connection…" />}
        {health.isError && (
          <Message tone="error" title="The service is not available">
            <p>{health.error.message}</p>
          </Message>
        )}
        {health.isSuccess && <Result health={health.data} />}
        <div>
          <Button
            variant="secondary"
            busy={health.isFetching}
            onClick={() => void health.refetch({ cancelRefetch: false })}
          >
            {health.isFetching ? 'Checking…' : 'Check again'}
          </Button>
        </div>
      </Panel>
    </Page>
  );
}

function Result({ health }: { health: Health }) {
  const connected = health.database === 'UP';
  return (
    <div className={styles.result}>
      <Message
        tone={connected ? 'success' : 'warning'}
        title={connected ? 'Everything is connected' : 'The database is not responding'}
      />
      <dl className={styles.grid}>
        <div className={styles.stat}>
          <dt>API</dt>
          <dd>
            <span className={`${styles.pulse} ${styles.up}`} aria-hidden="true" />
            Connected
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>Database</dt>
          <dd>
            <span
              className={`${styles.pulse} ${connected ? styles.up : styles.down}`}
              aria-hidden="true"
            />
            {connected ? 'Connected' : 'Not connected'}
          </dd>
        </div>
      </dl>
    </div>
  );
}
