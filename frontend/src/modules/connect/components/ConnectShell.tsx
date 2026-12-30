import type { ReactNode } from 'react';
import { Bookmark, CircleDot, Compass, Handshake, Home, Trophy, User, Users } from 'lucide-react';
import { NavLink } from 'react-router';
import { Breadcrumbs, type Crumb } from '../../../design-system/Breadcrumbs';
import styles from './ConnectShell.module.css';

const CONNECT_NAV: {
  label: string;
  to: string;
  end?: boolean;
  icon: typeof Home;
}[] = [
  { label: 'Home Feed', to: '/connect', end: true, icon: Home },
  { label: 'My Network', to: '/connect/network', icon: Users },
  { label: 'Challenges', to: '/connect/challenges', icon: Trophy },
  { label: 'Collaboration', to: '/connect/collaboration', icon: Handshake },
  { label: 'U Circles', to: '/connect/circles', icon: CircleDot },
  { label: 'Opportunities', to: '/connect/opportunities', icon: Compass },
  { label: 'My Profile', to: '/connect/profile', icon: User },
  { label: 'Saved', to: '/connect/saved', icon: Bookmark },
];

/**
 * U Connect's refined shell: exactly 8 navigation sections, selective glass rail,
 * clean crisp center workspace, and optional right contextual panel.
 */
export function ConnectShell({
  title,
  subtitle,
  breadcrumbs,
  primaryAction,
  aside,
  children,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  primaryAction?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.layout} ${aside ? styles.threeCol : styles.twoCol}`}>
      <title>{`${title} – U Connect – Unified Platform`}</title>

      <aside className={styles.rail} aria-label="U Connect navigation">
        <div className={styles.brand}>
          <span className={styles.brandTitle}>U Connect</span>
          <span className={styles.brandTag}>Connect. Create. Prove. Grow.</span>
        </div>
        <div className={styles.navList}>
          {CONNECT_NAV.map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={styles.navItem}>
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      <div className={styles.main}>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <div className={styles.mobileTabs} role="group" aria-label="U Connect sections">
          {CONNECT_NAV.map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={styles.mobileTab}>
              <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <h1>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {primaryAction && <div className={styles.headerAction}>{primaryAction}</div>}
        </header>

        <div className={styles.content}>{children}</div>
      </div>

      {aside && <aside className={styles.aside}>{aside}</aside>}
    </div>
  );
}
