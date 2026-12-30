import type { ReactNode } from 'react';
import styles from './Message.module.css';

interface MessageProps {
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  children?: ReactNode;
}

/** A message inside the page. Errors interrupt screen readers; other tones wait politely. */
export function Message({ tone, title, children }: MessageProps) {
  return (
    <div
      className={`${styles.message} ${styles[tone]}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <p className={styles.title}>{title}</p>
      {children}
    </div>
  );
}
