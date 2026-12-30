import { Link } from 'react-router';
import { Button } from '../design-system/Button';
import { Message } from '../design-system/Message';

export function NotFoundPage() {
  return (
    <>
      <title>Page not available</title>
      <h1>This page is not available</h1>
      <p>It may have been removed, or you may not have access.</p>
      <p>
        <Link to="/">Go to the start page</Link>
      </p>
    </>
  );
}

/** Shown when a page fails while it is being displayed. */
export function CrashPage() {
  return (
    <main>
      <Message tone="error" title="This page stopped working">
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
