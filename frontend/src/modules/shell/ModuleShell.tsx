import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { Breadcrumbs, type Crumb } from '../../design-system/Breadcrumbs';
import { useAccount, WORKSPACE_NAMES } from '../identity';
import { getModuleNav, MODULE_BY_ID, type ModuleId } from './moduleConfig';
import styles from './ModuleShell.module.css';

/**
 * Shared Level-2 module frame for all five modules (desktop left rail, mobile scrollable tabs).
 * Every future module mounts inside this shell so identity, context, and design remain unified.
 */
export function ModuleShell({
  moduleId,
  title,
  subtitle,
  breadcrumbs,
  primaryAction,
  sidebar,
  children,
}: {
  moduleId: ModuleId;
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  primaryAction?: ReactNode;
  sidebar?: ReactNode;
  children: ReactNode;
}) {
  const account = useAccount();
  const meta = MODULE_BY_ID[moduleId];
  const Icon = meta.icon;
  const navItems = getModuleNav(moduleId, account.workspace);
  const hasRail = navItems.length > 0 || Boolean(sidebar);

  return (
    <div className={`${styles.shell} ${hasRail ? styles.withRail : ''}`}>
      <title>{`${title} – ${meta.name} – Unified Platform`}</title>

      {hasRail && (
        <aside className={styles.rail} aria-label={`${meta.name} navigation`}>
          <div className={styles.railHead}>
            <span className={`${styles.iconBadge} ${styles[meta.accent]}`}>
              <Icon width={19} height={19} />
            </span>
            <div className={styles.railTitle}>
              <span className={styles.moduleName}>{meta.name}</span>
              <span className={styles.moduleCat}>{meta.category}</span>
            </div>
          </div>

          {meta.showWorkspaceBadge && (
            <div className={styles.workspaceNote}>
              <span>Working as</span>
              <strong>{WORKSPACE_NAMES[account.workspace]}</strong>
            </div>
          )}

          {navItems.length > 0 && (
            <div className={styles.menuList}>
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={styles.menuLink}>
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}

          {sidebar}
        </aside>
      )}

      <div className={styles.content}>
        {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

        <div className={styles.pageHead}>
          <div className={styles.headingGroup}>
            {!hasRail && (
              <span className={`${styles.iconBadge} ${styles[meta.accent]}`}>
                <Icon width={20} height={20} />
              </span>
            )}
            <div>
              <h1>{title}</h1>
              {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            </div>
          </div>
          {primaryAction && <div className={styles.action}>{primaryAction}</div>}
        </div>

        {navItems.length > 0 && (
          <div className={styles.mobileTabs} role="group" aria-label={`${meta.name} sections`}>
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={styles.mobileTab}>
                {item.label}
              </NavLink>
            ))}
          </div>
        )}

        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
