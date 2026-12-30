import { useEffect, useRef } from 'react';
import styles from './Message.module.css';

export interface Problem {
  /** The id of the control to correct. Leave out when the problem belongs to no control. */
  fieldId?: string;
  message: string;
}

/** Lists what must be corrected and takes the focus, so that nobody misses it. */
export function ErrorSummary({ title, problems }: { title: string; problems: Problem[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), [problems]);
  return (
    <div ref={box} className={`${styles.message} ${styles.error}`} role="alert" tabIndex={-1}>
      <p className={styles.title}>{title}</p>
      <ul className={styles.list}>
        {problems.map(({ fieldId, message }) => (
          <li key={`${fieldId}:${message}`}>
            {fieldId ? (
              <a
                href={`#${fieldId}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(fieldId)?.focus();
                }}
              >
                {message}
              </a>
            ) : (
              message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
