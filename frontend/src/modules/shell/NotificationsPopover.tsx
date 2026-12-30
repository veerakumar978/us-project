import { useEffect, useId, useRef, useState } from 'react';
import { BellIcon } from '../../design-system/Icons';
import { AnimatedListItem } from '../../design-system/motion';
import { SimulatedLabel } from '../../design-system/Tag';
import styles from './NotificationsPopover.module.css';

/**
 * Sample notifications bell (P2-10). Marked Simulated; events arrive once modules emit them.
 */
export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <button
        type="button"
        className={styles.bell}
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <BellIcon width={18} height={18} />
      </button>

      {open && (
        <div
          id={panelId}
          className={styles.popover}
          role="region"
          aria-label="Sample notifications"
        >
          <div className={styles.head}>
            <strong>Notifications</strong>
            <SimulatedLabel>Simulated</SimulatedLabel>
          </div>
          <AnimatedListItem index={0}>
            <p className={styles.empty}>No updates yet.</p>
          </AnimatedListItem>
          <AnimatedListItem index={1}>
            <p className={styles.note}>
              Sample events for connections, proposals, applications, and messages will appear here
              as each module emits them.
            </p>
          </AnimatedListItem>
        </div>
      )}
    </div>
  );
}
