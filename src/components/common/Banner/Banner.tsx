import type { HTMLAttributes, ReactNode } from 'react';
import classNames from 'classnames';
import Icon, { type IconName } from '../Icon/Icon';
import styles from './Banner.classes';

export type BannerVariant = 'warning' | 'success' | 'info';

export interface BannerProps extends HTMLAttributes<HTMLDivElement> {
  variant: BannerVariant;
  title: string;
  children: ReactNode;
}

const ICONS: Record<BannerVariant, IconName> = {
  warning: 'alert',
  success: 'check-circle',
  info: 'info',
};

const Banner = ({ variant, title, children, className, ...rest }: BannerProps) => (
  <div {...rest} className={classNames(styles.root, styles[variant], className)} role="status">
    <p className={styles.title}>
      <Icon name={ICONS[variant]} size="sm" />
      {title}
    </p>
    <div className={styles.body}>{children}</div>
  </div>
);

export default Banner;
