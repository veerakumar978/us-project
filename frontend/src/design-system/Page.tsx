import type { ReactNode } from 'react';
import styles from './Page.module.css';

/** The frame of a page: browser title, one main heading and glass surface layout. */
export function Page({
  title,
  heading = title,
  narrow = false,
  wide = false,
  eyebrow,
  children,
}: {
  title: string;
  heading?: ReactNode;
  narrow?: boolean;
  wide?: boolean;
  eyebrow?: ReactNode;
  children: ReactNode;
}) {
  const mode = narrow ? styles.narrow : wide ? styles.wide : '';
  return (
    <div className={`${styles.page} ${mode}`}>
      <title>{`${title} – Unified Platform`}</title>
      <div className={styles.titleBlock}>
        {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
        <h1>{heading}</h1>
      </div>
      {children}
    </div>
  );
}

export const Panel = ({
  title,
  className,
  children,
}: {
  title?: string;
  className?: string;
  children: ReactNode;
}) => (
  <section className={[styles.panel, className].filter(Boolean).join(' ')}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

export const Actions = ({ children }: { children: ReactNode }) => (
  <div className={styles.actions}>{children}</div>
);
