import type { HTMLAttributes } from 'react';
import classNames from 'classnames';
import styles from './Badge.classes';

export type BadgeColor = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  color?: BadgeColor;
  dot?: boolean;
}

const Badge = ({ color = 'neutral', dot = false, className, children, ...rest }: BadgeProps) => (
  <span {...rest} className={classNames(styles.root, styles[color], 'app-tag', className)}>
    {dot && <span className={styles.dot} aria-hidden />}
    {children}
  </span>
);

export default Badge;
