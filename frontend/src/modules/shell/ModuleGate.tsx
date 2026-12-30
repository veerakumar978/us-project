import { Lock } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { ButtonLink } from '../../design-system/ButtonLink';
import { SimulatedLabel } from '../../design-system/Tag';
import { hasModuleAccess, type PlanModuleId } from '../../shared/api/identity';
import { useAccount, useSignOut } from '../identity';
import { MODULE_BY_ID, type ModuleId } from './moduleConfig';
import styles from './ModuleGate.module.css';

const MODULE_LINKS: Record<PlanModuleId, string> = {
  connect: '/connect',
  freelancing: '/freelancing',
  learn: '/learn',
  jobs: '/jobs',
  chat: '/chat',
};

/** Blocks locked modules on Individual plans while keeping allowed modules open. */
export function ModuleGate({ moduleId }: { moduleId: ModuleId }) {
  const account = useAccount();
  const signOut = useSignOut();

  if (hasModuleAccess(account, moduleId)) {
    return <Outlet />;
  }

  const meta = MODULE_BY_ID[moduleId];
  const unlocked = account.allowedModules ?? [];

  return (
    <div className={styles.wrap}>
      <title>{meta.name} Locked – Unified Platform</title>
      <section className={styles.card} aria-labelledby="locked-heading">
        <div className={styles.iconRing} aria-hidden="true">
          <Lock size={28} strokeWidth={2} />
        </div>
        <SimulatedLabel>Individual Plan · Module Locked</SimulatedLabel>
        <h1 id="locked-heading">{meta.name} is locked on your plan</h1>
        <p className={styles.lead}>
          Your current credentials include access only to the modules you selected at checkout.
          Purchase <strong>Universal Access ($10)</strong> to unlock all 5 modules under one login.
        </p>

        {unlocked.length > 0 && (
          <div className={styles.unlockedBox}>
            <span className={styles.unlockedLabel}>Your unlocked modules:</span>
            <div className={styles.chips}>
              {unlocked.map((id) => (
                <Link key={id} to={MODULE_LINKS[id]} className={styles.chip}>
                  {MODULE_BY_ID[id]?.name ?? id}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className={styles.actions}>
          <ButtonLink to="/dashboard">Back to Dashboard</ButtonLink>
          <button
            type="button"
            className={styles.signOutBtn}
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
          >
            Sign out &amp; upgrade ($10 Universal)
          </button>
        </div>
      </section>
    </div>
  );
}
