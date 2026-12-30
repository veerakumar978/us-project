import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import styles from './MotionPrimitives.module.css';

/** Slow, low-contrast Ice Blue ambient aurora wash (use max 1 animated background per page). */
export function AuroraWash() {
  return <div className={styles.aurora} aria-hidden="true" />;
}

/** Gentle once-on-load word blur reveal for hero headlines. */
export function BlurText({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(' ');
  return (
    <span className={`${styles.blurText} ${className}`}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className={styles.blurWord}
          style={{ animationDelay: `${index * 65}ms` }}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

/** Lightweight radial spotlight card tracking mouse subtly in Royal Blue without layout thrash. */
export function SpotlightCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function onEnter() {
    rectRef.current = ref.current?.getBoundingClientRect() ?? null;
  }

  function onMove(event: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--spot-x', `${x}px`);
      el.style.setProperty('--spot-y', `${y}px`);
    });
  }

  return (
    <div
      ref={ref}
      className={`${styles.spotlight} ${className}`}
      onMouseEnter={onEnter}
      onMouseMove={onMove}
      onMouseLeave={() => {
        rectRef.current = null;
      }}
    >
      {children}
    </div>
  );
}

/** Subtle orbiting Royal Blue light-rim wrapper for primary hero CTA buttons. */
export function StarBorder({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`${styles.starBorder} ${className}`}>{children}</div>;
}

/** Smooth count-up for numeric dashboard stats (instant value under prefers-reduced-motion). */
export function CountUp({
  to,
  suffix = '',
  durationMs = 700,
}: {
  to: number;
  suffix?: string;
  durationMs?: number;
}) {
  const [value, setValue] = useState(to);
  const lastRef = useRef(to);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (reduced || to <= 0) return undefined;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(to * eased);
      if (next !== lastRef.current) {
        lastRef.current = next;
        setValue(next);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, durationMs]);

  return (
    <>
      {value.toLocaleString('en-US')}
      {suffix}
    </>
  );
}

/** Gentle content reveal wrapper. */
export function FadeContent({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  return (
    <div
      className={`${styles.fadeContent} ${className}`}
      style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/** Staggered entrance item for notifications, feeds, and lists. */
export function AnimatedListItem({
  children,
  index,
  className = '',
}: {
  children: ReactNode;
  index: number;
  className?: string;
}) {
  return (
    <div
      className={`${styles.listItem} ${className}`}
      style={{ animationDelay: `${index * 45}ms` }}
    >
      {children}
    </div>
  );
}

/** Accessible infinite platform/module marquee with Pause/Play button (WCAG 2.2 AA). */
export function LogoLoop({ items, label }: { items: readonly string[]; label: string }) {
  const [paused, setPaused] = useState(false);
  const doubled = [...items, ...items];

  return (
    <div className={styles.loopWrap} role="region" aria-label={label}>
      <div className={styles.loopViewport}>
        <div className={`${styles.loopTrack} ${paused ? styles.loopPaused : ''}`}>
          {doubled.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className={styles.loopItem}
              aria-hidden={idx >= items.length ? true : undefined}
            >
              <span className={styles.loopDot} aria-hidden="true" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        className={styles.loopBtn}
        onClick={() => setPaused((prev) => !prev)}
        aria-pressed={paused}
        aria-label={paused ? 'Resume marquee' : 'Pause marquee'}
      >
        {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
        <span>{paused ? 'Play' : 'Pause'}</span>
      </button>
    </div>
  );
}
