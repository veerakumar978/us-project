import { Link, type LinkProps } from 'react-router';
import styles from './Button.module.css';

/** Looks like a button, but goes to a page. */
export const ButtonLink = ({
  variant = 'primary',
  ...rest
}: LinkProps & { variant?: 'primary' | 'secondary' }) => (
  <Link {...rest} className={`${styles.button} ${styles.link} ${styles[variant]}`} />
);
