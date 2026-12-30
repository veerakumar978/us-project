import { useEffect, useId, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  Home,
  LogOut,
  MessageCircle,
  Search,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { BrandMark } from '../design-system/Icons';
import { useSession, useSignOut, WorkspaceSwitcher } from '../modules/identity';
import WebThreads from '../modules/home/WebThreads';
import { NotificationsPopover } from '../modules/shell';
import styles from './Layout.module.css';

const TOP_NAV = [
  { id: 'home', label: 'Home', ariaLabel: 'Home', to: '/dashboard', end: true, icon: Home },
  { id: 'connect', label: 'Connect', ariaLabel: 'U Connect', to: '/connect', icon: Users },
  {
    id: 'freelancing',
    label: 'Freelancing',
    ariaLabel: 'U Freelancing',
    to: '/freelancing',
    icon: Briefcase,
  },
  { id: 'learn', label: 'Learn', ariaLabel: 'U Learn', to: '/learn', icon: BookOpen },
  { id: 'jobs', label: 'Jobs', ariaLabel: 'Jobs', to: '/jobs', icon: Search },
  { id: 'chat', label: 'Chat', ariaLabel: 'U Chat', to: '/chat', icon: MessageCircle },
] as const;

const DOCK_NAV = TOP_NAV.filter((item) => item.id !== 'home');

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Shared application shell: floating glass pill navigation, profile greeting menu, and mobile dock. */
export function Layout() {
  const user = useSession().data?.user;
  const active = user?.status === 'ACTIVE';
  const signOut = useSignOut();
  const { pathname } = useLocation();
  const isHome = pathname === '/' && !active;
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    setMenuOpen(false);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [menuOpen]);

  const firstName = user?.displayName.trim().split(/\s+/)[0] || 'there';

  return (
    <>
      {isHome && (
        <div className={styles.homeBackdrop} aria-hidden="true">
          <WebThreads
            colors={['#5227FF', '#FF9FFC']}
            coreColor="#FFFFFF"
            threadCount={6}
            spread={0.22}
            glow={0.026}
            falloff={0.62}
            thickness={1.2}
            brightness={0.82}
            opacity={0.95}
            depth={0.35}
            pulses={0.45}
            fade={0.06}
            grain={0.03}
            intro={false}
          />
        </div>
      )}
      <a className={styles.skip} href="#main">
        Skip to main content
      </a>
      <header className={`${styles.header} ${isHome ? styles.headerHome : ''}`}>
        <p className={styles.notice}>
          Non-production demonstration. Do not enter real information.
        </p>
        <div className={styles.barWrap}>
          <div className={styles.bar}>
            <Link to={active ? '/dashboard' : '/'} className={styles.brand}>
              <BrandMark className={styles.logo} />
              <span className={styles.brandText}>
                <span className={styles.name}>Unified Platform</span>
                <span className={styles.sub}>Nova5 Hybrid POC</span>
              </span>
            </Link>

            {active && (
              <nav className={styles.modules} aria-label="Modules">
                {TOP_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.to}
                      end={'end' in item ? item.end : undefined}
                      className={styles.moduleLink}
                      aria-label={item.ariaLabel}
                    >
                      <Icon
                        size={16}
                        strokeWidth={1.9}
                        className={styles.moduleIcon}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            )}

            <nav className={styles.links} aria-label="Account">
              {user === null && (
                <>
                  <NavLink to="/sign-in" className={styles.navLink}>
                    Sign in
                  </NavLink>
                  <NavLink to="/register" className={`${styles.navLink} ${styles.navCta}`}>
                    Create account
                  </NavLink>
                </>
              )}
              {active && (
                <>
                  <NotificationsPopover />
                  <div ref={menuRef} className={styles.profileMenuWrap}>
                    <button
                      type="button"
                      className={styles.profileTrigger}
                      aria-expanded={menuOpen}
                      aria-controls={menuId}
                      onClick={() => setMenuOpen((prev) => !prev)}
                    >
                      <span className={styles.avatarChip} aria-hidden="true">
                        {initialsOf(user.displayName)}
                      </span>
                      <span className={styles.greeting}>Hi {firstName}</span>
                      <span className={styles.srOnly}> Account menu</span>
                      <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
                    </button>

                    {menuOpen && (
                      <div id={menuId} className={styles.dropdown} role="menu" aria-label="Account">
                        <div className={styles.dropdownHead}>
                          <strong>{user.displayName}</strong>
                          <span>{user.email}</span>
                        </div>
                        <NavLink
                          to="/profile"
                          className={styles.dropdownItem}
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <User size={15} aria-hidden="true" />
                          <span>My profile</span>
                        </NavLink>
                        <NavLink
                          to="/account"
                          className={styles.dropdownItem}
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <Settings size={15} aria-hidden="true" />
                          <span>Account</span>
                        </NavLink>
                        <button
                          type="button"
                          className={`${styles.dropdownItem} ${styles.dropdownSignOut}`}
                          role="menuitem"
                          aria-disabled={signOut.isPending || undefined}
                          onClick={() => {
                            if (!signOut.isPending) {
                              setMenuOpen(false);
                              signOut.mutate();
                            }
                          }}
                        >
                          <LogOut size={15} aria-hidden="true" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
              {user && !active && (
                <button
                  type="button"
                  className={styles.navButton}
                  aria-disabled={signOut.isPending || undefined}
                  onClick={() => {
                    if (!signOut.isPending) signOut.mutate();
                  }}
                >
                  Sign out
                </button>
              )}
            </nav>
          </div>
        </div>
        {user && pathname !== '/' && <WorkspaceSwitcher account={user} />}
        {signOut.isError && (
          <p role="alert" className={styles.problem}>
            You are still signed in. {signOut.error.message}
          </p>
        )}
      </header>

      <main id="main" ref={main} className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>

      <footer
        className={`${styles.footer} ${active ? styles.footerWithDock : ''} ${isHome ? styles.footerHome : ''}`}
      >
        <div className={styles.footerInner}>
          <p className={styles.footerNote}>
            Unified Social Networking Platform · Phase 1 Hybrid POC · Not security-certified
          </p>
          <div className={styles.footerLinks}>
            {active && <Link to="/dashboard">Dashboard</Link>}
            <Link to="/status">System status</Link>
            <Link to="/">Home</Link>
          </div>
        </div>
      </footer>

      {active && (
        <nav
          className={`${styles.bottomDock} ${isHome ? styles.bottomDockHome : ''}`}
          aria-label="Modules"
        >
          {DOCK_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                className={styles.dockLink}
                aria-label={item.ariaLabel}
              >
                <Icon size={19} strokeWidth={1.85} aria-hidden="true" />
                <span>{item.id === 'freelancing' ? 'Work' : item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}

      <ScrollRestoration />
    </>
  );
}
