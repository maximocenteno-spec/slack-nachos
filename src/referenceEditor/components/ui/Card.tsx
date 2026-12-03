import type { HTMLAttributes, ReactNode } from 'react';
import { Text } from './Text';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Small uppercase overline above the title. */
  eyebrow?: ReactNode;
  /** Section title rendered in the header. */
  title?: ReactNode;
  /** Trailing header content (e.g. an action button or status). */
  headerActions?: ReactNode;
  /** `lg` uses the 12px radius reserved for large shell cards. */
  size?: 'md' | 'lg';
  children?: ReactNode;
}

/**
 * A surface card: 1px border + 8px radius (12px for large shell cards),
 * borders over shadows. Header slots (eyebrow / title / actions) are optional —
 * omit them for a plain surface.
 */
export function Card({
  eyebrow,
  title,
  headerActions,
  size = 'md',
  className,
  children,
  ...rest
}: CardProps) {
  const classes = ['sdc-card', size === 'lg' ? 'sdc-card--lg' : null, className]
    .filter(Boolean)
    .join(' ');
  const hasHeader = eyebrow != null || title != null || headerActions != null;

  return (
    <div className={classes} {...rest}>
      {hasHeader ? (
        <div className="sdc-card__header">
          {eyebrow != null ? (
            <Text variant="overline" className="sdc-card__eyebrow">
              {eyebrow}
            </Text>
          ) : null}
          {title != null ? (
            <Text variant="section-title" className="sdc-card__title">
              {title}
            </Text>
          ) : null}
          {headerActions}
        </div>
      ) : null}
      {children}
    </div>
  );
}
