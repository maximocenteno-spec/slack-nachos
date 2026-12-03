import type { HTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** Optional leading glyph (e.g. sparkle on a CLAUDE pill). */
  icon?: IconName;
  children: ReactNode;
}

/**
 * A softly rounded rectangular tag used for `CURRENT`, `CLAUDE`, `THINKING BLOCK`, persona and type
 * chips. Uppercase by design; tone maps to the semantic color families.
 * Exported as both `Badge` and `Pill` — the mockup uses both words.
 */
export function Badge({ tone = 'neutral', icon, className, children, ...rest }: BadgeProps) {
  const classes = ['app-tag', 'sdc-badge', `sdc-badge--${tone}`, className].filter(Boolean).join(' ');
  return (
    <span className={classes} {...rest}>
      {icon ? <Icon name={icon} size="sm" /> : null}
      {children}
    </span>
  );
}

export { Badge as Pill };
