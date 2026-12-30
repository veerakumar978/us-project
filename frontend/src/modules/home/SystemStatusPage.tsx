import { useQuery } from '@tanstack/react-query';
import { Button } from '../../design-system/Button';
import { Message } from '../../design-system/Message';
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
    <div className={styles.page}>
      <title>System status</title>
      <h1>System status</h1>
      <p>Shows whether the parts of the platform can reach each other.</p>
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
    </div>
  );
}

function Result({ health }: { health: Health }) {
  const connected = health.database === 'UP';
  return (
    <Message
      tone={connected ? 'success' : 'warning'}
      title={connected ? 'Everything is connected' : 'The database is not responding'}
    >
      <dl className={styles.facts}>
        <dt>API</dt>
        <dd>Connected</dd>
        <dt>Database</dt>
        <dd>{connected ? 'Connected' : 'Not connected'}</dd>
      </dl>
    </Message>
  );
}
