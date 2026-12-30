import styles from './Tag.module.css';

export function TagList({ label, items }: { label: string; items: string[] }) {
  return (
    <ul className={styles.tags} aria-label={label}>
      {items.map((item) => (
        <li key={item} className={styles.tag}>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Marks everything that only works for the demonstration. */
export const SimulatedLabel = ({ children = 'Simulated' }: { children?: string }) => (
  <span className={styles.simulated}>{children}</span>
);
