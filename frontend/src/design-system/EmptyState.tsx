import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

/** CMP-24: Honest empty state with a calm visual anchor and optional next step. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  headingLevel = 'h2',
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  return (
    <div className={styles.empty}>
      {icon && <span className={styles.icon}>{icon}</span>}
      <div className={styles.copy}>
        <Heading className={styles.title}>{title}</Heading>
        <p>{description}</p>
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
