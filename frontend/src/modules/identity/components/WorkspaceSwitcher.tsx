import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Account, openWorkspace } from '../../../shared/api/identity';
import { updateAccount } from '../session/session';
import { WORKSPACE_NAMES } from './roleText';
import styles from './WorkspaceSwitcher.module.css';

/**
 * PG-COM-09. Changes what is shown, never what is allowed. Hidden when there is only one workspace.
 * The full navigation of each workspace arrives in Step 9.
 */
export function WorkspaceSwitcher({ account }: { account: Account }) {
  const client = useQueryClient();
  const open = useMutation({
    mutationFn: openWorkspace,
    onSuccess: (updated) => updateAccount(client, updated),
  });
  if (account.workspaces.length < 2) return null;
  return (
    <div className={styles.wrap}>
      <div className={styles.switcher} role="group" aria-label="Workspace">
        <span className={styles.label} aria-hidden="true">
          Workspace
        </span>
        {account.workspaces.map((workspace) => (
          <button
            key={workspace}
            type="button"
            aria-pressed={workspace === account.workspace}
            aria-disabled={open.isPending || undefined}
            onClick={() => {
              if (!open.isPending && workspace !== account.workspace) open.mutate(workspace);
            }}
          >
            {WORKSPACE_NAMES[workspace]}
          </button>
        ))}
        <span className={styles.status} role="status">
          {open.isError ? open.error.message : ''}
        </span>
      </div>
    </div>
  );
}
