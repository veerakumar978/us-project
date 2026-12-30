import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { Button } from '../../../design-system/Button';
import { Actions } from '../../../design-system/Page';
import form from './Form.module.css';

/** Asks before unsaved changes are lost, inside the application and when the tab is closed. */
export function LeaveWarning({ unsaved }: { unsaved: () => boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const blocker = useBlocker(
    ({ nextLocation }) => unsaved() && !(nextLocation.state as { leave?: boolean } | null)?.leave,
  );
  const blocked = blocker.state === 'blocked';

  useEffect(() => {
    if (blocked) dialog.current?.showModal();
    else dialog.current?.close();
  }, [blocked]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  return (
    <dialog
      ref={dialog}
      className={form.dialog}
      aria-labelledby="leave-title"
      onCancel={(event) => {
        event.preventDefault();
        blocker.reset?.();
      }}
    >
      <div>
        <h2 id="leave-title">Leave without saving?</h2>
        <p>Your changes on this page will be lost.</p>
        <Actions>
          <Button onClick={() => blocker.reset?.()}>Keep editing</Button>
          <Button variant="secondary" onClick={() => blocker.proceed?.()}>
            Leave without saving
          </Button>
        </Actions>
      </div>
    </dialog>
  );
}
