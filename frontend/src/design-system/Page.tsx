import type { ReactNode } from 'react';
import styles from './Page.module.css';

/** The frame of a page: browser title, one main heading and content of readable width. */
export function Page({
  title,
  heading = title,
  narrow = false,
  children,
}: {
  title: string;
  heading?: ReactNode;
  narrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.page} ${narrow ? styles.narrow : ''}`}>
      <title>{`${title} – Unified Platform`}</title>
      <h1>{heading}</h1>
      {children}
    </div>
  );
}

export const Panel = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section className={styles.panel}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

export const Actions = ({ children }: { children: ReactNode }) => (
  <div className={styles.actions}>{children}</div>
);
