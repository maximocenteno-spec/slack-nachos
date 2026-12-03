import type { HTMLAttributes } from 'react';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** Display name — used for the image alt and to derive fallback initials. */
  name: string;
  /** Image URL; falls back to initials when absent. */
  src?: string;
  size?: AvatarSize;
}

/** Up to two initials from the leading words of a name. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.slice(0, 2).map((word) => word[0]);
  return letters.join('');
}

/**
 * A persona / workspace avatar. Shows the image when `src` is given, otherwise
 * initials on a branded surface.
 */
export function Avatar({ name, src, size = 'md', className, ...rest }: AvatarProps) {
  const classes = ['sdc-avatar', `sdc-avatar--${size}`, className].filter(Boolean).join(' ');
  return (
    <span className={classes} {...rest}>
      {src ? (
        <img className="sdc-avatar__img" src={src} alt={name} />
      ) : (
        <span aria-hidden>{initialsOf(name)}</span>
      )}
    </span>
  );
}
