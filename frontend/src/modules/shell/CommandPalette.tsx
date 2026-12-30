import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  LayoutDashboard,
  MessageCircle,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import styles from './CommandPalette.module.css';

interface CommandItem {
  id: string;
  label: string;
  description: string;
  group: string;
  to: string;
  icon: typeof Search;
}

const COMMANDS: CommandItem[] = [
  { id: 'dash', label: 'Dashboard', description: 'Your unified home workspace', group: 'Core', to: '/dashboard', icon: LayoutDashboard },
  { id: 'connect', label: 'U Connect', description: 'Home Feed, SkillProof, U Help, Circles', group: 'Module', to: '/connect', icon: Users },
  { id: 'connect-net', label: 'My Network', description: 'Connections and people discovery', group: 'Connect', to: '/connect/network', icon: Users },
  { id: 'freelance', label: 'U Freelancing', description: 'Marketplace, services, projects', group: 'Module', to: '/freelancing', icon: Briefcase },
  { id: 'freelance-req', label: 'Requests & U Quotes', description: 'Quick Hire and custom quotations', group: 'Freelance', to: '/freelancing/requests', icon: Briefcase },
  { id: 'freelance-eng', label: 'Engagements (U Progress)', description: 'Deliverables and simulated payment status', group: 'Freelance', to: '/freelancing/engagements', icon: Briefcase },
  { id: 'learn', label: 'U Learn', description: 'Courses (en/te/hi), paths, labs, mentors', group: 'Module', to: '/learn', icon: BookOpen },
  { id: 'learn-cert', label: 'Certificates', description: 'Issued learning certificates', group: 'Learn', to: '/learn/certificates', icon: BookOpen },
  { id: 'jobs', label: 'U Career / Jobs', description: 'Job search, Career DNA, Proof-to-Job', group: 'Module', to: '/jobs', icon: Search },
  { id: 'jobs-apps', label: 'My Applications', description: 'Track submitted job applications', group: 'Career', to: '/jobs/applications', icon: Search },
  { id: 'chat', label: 'U Chat', description: 'Direct messages, workrooms, channels', group: 'Module', to: '/chat', icon: MessageCircle },
  { id: 'profile', label: 'My Profile', description: 'View your shared public profile', group: 'Account', to: '/profile', icon: User },
  { id: 'edit-profile', label: 'Edit Profile', description: 'Update headline, bio, skills & interests', group: 'Account', to: '/profile/edit', icon: User },
  { id: 'account', label: 'Account & Roles', description: 'Switch roles and workspace permissions', group: 'Account', to: '/account', icon: Settings },
  { id: 'legal', label: 'Privacy & Terms (US)', description: 'CCPA/CPRA, cookies, DMCA, data export', group: 'Legal', to: '/legal', icon: Scale },
  { id: 'status', label: 'System Status', description: 'Check live backend & database health', group: 'System', to: '/status', icon: ShieldCheck },
];

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [onClose]);

  function select(item: CommandItem) {
    onClose();
    navigate(item.to);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (event.key === 'Enter' && filtered[activeIndex]) {
      event.preventDefault();
      select(filtered[activeIndex]);
    }
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Quick navigation">
      <button
        type="button"
        aria-label="Close quick navigation"
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, border: 0, background: 'transparent', cursor: 'default' }}
      />
      <div className={styles.dialog} style={{ position: 'relative', zIndex: 1 }}>
        <div className={styles.searchRow}>
          <Search size={18} className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={inputRef}
            className={styles.input}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Jump to any module, workspace, privacy setting…"
            aria-label="Search commands"
          />
          <button type="button" className={styles.kbd} onClick={onClose}>
            Esc
          </button>
        </div>

        {filtered.length === 0 ? (
          <p className={styles.empty}>No matching screens for “{query}”.</p>
        ) : (
          <ul className={styles.list} role="listbox" aria-label="Navigation results">
            {filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`${styles.item} ${idx === activeIndex ? styles.itemActive : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => select(item)}
                  >
                    <span className={styles.itemLeft}>
                      <span className={styles.itemIcon} aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span className={styles.itemText}>
                        <strong>{item.label}</strong>
                        <span>{item.description}</span>
                      </span>
                    </span>
                    <span className={styles.itemGroup}>{item.group}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className={styles.footer}>
          <span>Use ↑ ↓ arrows and Enter to navigate</span>
          <span>Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
}

/** Global keyboard command palette (Ctrl/Cmd + K) for instant navigation across all 5 modules. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <CommandPaletteDialog onClose={onClose} />;
}
