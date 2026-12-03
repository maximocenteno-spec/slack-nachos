import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName, type IconSize } from './Icon';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  icon: IconName;
  /** Accessible name — also used as the native tooltip. Required. */
  label: string;
  iconSize?: IconSize;
  /** Tints the glyph with the danger color on hover/focus. */
  tone?: 'default' | 'danger';
}

/**
 * An icon-only button. It always carries an accessible name (`aria-label`) and
 * a `title` tooltip, and its hit area is ≥ 44×44px even though the glyph is
 * 20px (see `.sdc-icon-btn` in primitives.css).
 */
export function IconButton({
  icon,
  label,
  iconSize = 'md',
  tone = 'default',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  const classes = [
    'sdc-icon-btn',
    tone === 'danger' ? 'sdc-icon-btn--danger' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
