import { Outlet } from 'react-router';
import styles from './Layout.module.css';

/** Frame for public pages. The signed-in shell with module navigation is added in Step 9. */
export function Layout() {
  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to main content
      </a>
      <header>
        <p className={styles.notice}>
          Non-production demonstration. Do not enter real information.
        </p>
        <div className={styles.bar}>
          <span className={styles.name}>Unified Social Networking Platform</span>
        </div>
      </header>
      <main id="main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
