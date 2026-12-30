import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

/** CMP-24: Honest empty state with a calm visual anchor and optional next step. */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      {icon && <span className={styles.icon}>{icon}</span>}
      <div className={styles.copy}>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
