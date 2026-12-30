import type { ReactNode } from 'react';
import {
  Bookmark,
  Briefcase,
  Compass,
  FileText,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  PlusCircle,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { NavLink } from 'react-router';
import { Breadcrumbs, type Crumb } from '../../../design-system/Breadcrumbs';
import { useAccount, WORKSPACE_NAMES } from '../../identity';
import styles from './FreelanceShell.module.css';

interface NavEntry {
  label: string;
  to: string;
  end?: boolean;
  icon: typeof Compass;
}

/**
 * Role-aware U Freelancing navigation shell.
 * Dual-mode users switch Client vs Freelancer cleanly via the existing WorkspaceSwitcher.
 */
export function FreelanceShell({
  title,
  subtitle,
  breadcrumbs,
  primaryAction,
  wide,
  children,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  primaryAction?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  const account = useAccount();
  const isClient = account.roles.some((r) => r.code === 'CLIENT');
  const isFreelancer = account.roles.some((r) => r.code === 'FREELANCER');

  const commonNav: NavEntry[] = [
    { label: 'Marketplace', to: '/freelancing', end: true, icon: Compass },
    { label: 'Find Freelancers', to: '/freelancing/freelancers', icon: Users },
    { label: 'Explore Services', to: '/freelancing/services', icon: Sparkles },
    { label: 'Find Projects', to: '/freelancing/projects', icon: Search },
  ];

  const showFreelancer =
    isFreelancer && (account.workspace === 'FREELANCER' || account.workspace === 'PROFESSIONAL');
  const showClient =
    isClient && (account.workspace === 'CLIENT' || account.workspace === 'PROFESSIONAL');

  const workNav: NavEntry[] = [
    { label: 'Dashboard', to: '/freelancing/dashboard', icon: LayoutDashboard },
    ...(showFreelancer
      ? [
          { label: 'My Services', to: '/freelancing/my-services', icon: Briefcase },
          { label: 'My Proposals', to: '/freelancing/my-proposals', icon: FileText },
        ]
      : []),
    ...(showClient
      ? [
          { label: 'Post a Project', to: '/freelancing/projects/new', icon: PlusCircle },
          { label: 'My Projects', to: '/freelancing/my-projects', icon: FolderKanban },
        ]
      : []),
    { label: 'Requests & Quotes', to: '/freelancing/requests', icon: Inbox },
    { label: 'Engagements', to: '/freelancing/engagements', icon: FolderKanban },
    { label: 'Saved', to: '/freelancing/saved', icon: Bookmark },
  ];

  const allMobile = [...commonNav, ...workNav];

  return (
    <div className={`${styles.layout} ${wide ? styles.wide : ''}`}>
      <title>{`${title} – U Freelancing – Unified Platform`}</title>

      <aside className={styles.rail} aria-label="U Freelancing navigation">
        <div className={styles.brand}>
          <span className={styles.brandTitle}>U Freelancing</span>
          <span className={styles.brandTag}>Find Talent. Get Hired. Finish Work.</span>
        </div>

        <div className={styles.workspaceChip}>
          <span>Working as</span>
          <strong>{WORKSPACE_NAMES[account.workspace]}</strong>
        </div>

        <div className={styles.group}>
          <span className={styles.groupLabel}>Marketplace</span>
          {commonNav.map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={styles.navItem}>
              <Icon size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <div className={styles.group}>
          <span className={styles.groupLabel}>Workspace</span>
          {workNav.map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={styles.navItem}>
              <Icon size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      <div className={styles.main}>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <div className={styles.mobileTabs} role="group" aria-label="U Freelancing sections">
          {allMobile.map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={styles.mobileTab}>
              <Icon size={14} strokeWidth={1.85} aria-hidden="true" />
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
    </div>
  );
}
