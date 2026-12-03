import type { HTMLAttributes, ReactNode } from 'react';

export type StatusTone = 'success' | 'neutral' | 'warning' | 'danger';

export interface StatusDotProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
  /** The text label — required, so state is never color-only (§4). */
  children: ReactNode;
}

/**
 * A colored dot paired with a text label (e.g. a green dot + "Connected").
 * Color alone never conveys state, so the label is a required child.
 */
export function StatusDot({ tone = 'neutral', className, children, ...rest }: StatusDotProps) {
  const classes = ['sdc-status', `sdc-status--${tone}`, className].filter(Boolean).join(' ');
  return (
    <span className={classes} {...rest}>
      <span className="sdc-status__dot" aria-hidden />
      {children}
    </span>
  );
}
