import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../design-system/Button';
import { ShieldIcon } from '../../../design-system/Icons';
import { Message } from '../../../design-system/Message';
import { Actions, Page, Panel } from '../../../design-system/Page';
import { SimulatedLabel, TagList } from '../../../design-system/Tag';
import { addRole, type RoleCode } from '../../../shared/api/identity';
import { SELF_SERVICE } from '../components/roleText';
import { useAccount } from '../session/accountContext';
import { ownProfileQuery, updateAccount, useSignOut } from '../session/session';
import styles from './AccountPage.module.css';

/** PG-COM-07, basic version: identity, roles and sign-out. */
export function AccountPage() {
  const account = useAccount();
  const client = useQueryClient();
  const signOut = useSignOut();
  const [asking, setAsking] = useState<RoleCode | null>(null);
  const add = useMutation({
    mutationFn: addRole,
    onSuccess: (updated) => {
      updateAccount(client, updated);
      setAsking(null);
      void client.invalidateQueries({ queryKey: ownProfileQuery.queryKey });
    },
  });
  const held = new Set(account.roles.map(({ code }) => code));
  const available = SELF_SERVICE.filter(({ code }) => !held.has(code));
  return (
    <Page
      title="Account"
      eyebrow={
        <>
          <ShieldIcon width={16} height={16} />
          Identity &amp; access
        </>
      }
    >
      <Panel title="Sign-in details">
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Email</dt>
            <dd>{account.email}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Account</dt>
            <dd>
              {account.demoAccount ? <SimulatedLabel>Demo account</SimulatedLabel> : 'Active'}
            </dd>
          </div>
          {account.verificationSimulated && (
            <div className={styles.fact}>
              <dt>Verification</dt>
              <dd className={styles.verifyRow}>
                <SimulatedLabel /> Nobody has checked this email address.
              </dd>
            </div>
          )}
        </dl>
        <Actions>
          <Button variant="secondary" busy={signOut.isPending} onClick={() => signOut.mutate()}>
            Sign out
          </Button>
        </Actions>
      </Panel>
      <Panel title="Your roles">
        <TagList label="Your roles" items={account.roles.map(({ name }) => name)} />
        <p className={styles.sub}>Every role uses this same account and profile.</p>
        {add.isSuccess && !asking && <Message tone="success" title="The role is added" />}
        {add.isError && (
          <Message tone="error" title="The role was not added">
            <p>{add.error.message}</p>
          </Message>
        )}
        <div className={styles.roleList}>
          {available.map(({ code, name, meaning }) => (
            <div key={code} className={styles.role}>
              <div className={styles.roleInfo}>
                <h3>{name}</h3>
                <p>{meaning}</p>
              </div>
              {asking === code ? (
                <div role="group" aria-label={`Add the ${name} role?`} className={styles.confirm}>
                  <p>Roles cannot be removed yet.</p>
                  <Actions>
                    <Button busy={add.isPending} onClick={() => add.mutate(code)}>
                      Confirm {name}
                    </Button>
                    <Button variant="secondary" onClick={() => setAsking(null)}>
                      Cancel
                    </Button>
                  </Actions>
                </div>
              ) : (
                <Button variant="secondary" onClick={() => setAsking(code)}>
                  Add {name}
                </Button>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </Page>
  );
}
