import styles from './Skeleton.module.css';

/** CMP-25: Calm glass shimmer placeholder for loading states. */
export function Skeleton({
  width = '100%',
  height = '1rem',
  rounded = false,
}: {
  width?: string;
  height?: string;
  rounded?: boolean;
}) {
  return (
    <span
      className={`${styles.skeleton} ${rounded ? styles.rounded : ''}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
