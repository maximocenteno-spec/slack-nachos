import type { HTMLAttributes } from 'react';
import classNames from 'classnames';
import { getAvatarColor } from '../../../utils/messageText';
import styles from './Avatar.classes';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name?: string;
  size?: AvatarSize;
}

const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first) return '';
  if (parts.length === 1) return first.charAt(0).toUpperCase();
  return `${first.charAt(0)}${last?.charAt(0) ?? ''}`.toUpperCase();
};

const Avatar = ({ name = '', size = 'md', className, ...rest }: AvatarProps) => {
  const label = name.trim();
  const initials = initialsOf(label);

  return (
    <span
      {...rest}
      className={classNames(styles.root, styles[size], !label && styles.empty, className)}
      style={label ? { backgroundColor: getAvatarColor(label) } : undefined}
      role="img"
      aria-label={label || undefined}
    >
      {initials}
    </span>
  );
};

export default Avatar;
