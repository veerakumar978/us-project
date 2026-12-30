import { Link } from 'react-router';
import { ChevronRightIcon } from './Icons';
import styles from './Breadcrumbs.module.css';

export interface Crumb {
  label: string;
  to?: string;
}

/** CMP-04: Compact breadcrumb trail for nested module views. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className={styles.nav} aria-label="Breadcrumb">
      <ol className={styles.list}>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.label} className={styles.item}>
              {item.to && !last ? (
                <Link to={item.to}>{item.label}</Link>
              ) : (
                <span aria-current={last ? 'page' : undefined}>{item.label}</span>
              )}
              {!last && <ChevronRightIcon width={14} height={14} className={styles.sep} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
