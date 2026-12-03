import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon shown before the label (replaced by a spinner while loading). */
  leadingIcon?: IconName;
  /** Icon shown after the label. */
  trailingIcon?: IconName;
  /** Shows a spinner and blocks interaction; keeps the button in the layout. */
  loading?: boolean;
}

/**
 * The primary text button. Renders a real `<button>`; `type` defaults to
 * `button` so it never submits a form by accident. Consumes semantic tokens
 * only and shows the shared focus ring on `:focus-visible`.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  leadingIcon,
  trailingIcon,
  loading = false,
  disabled,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'sdc-btn',
    `sdc-btn--${variant}`,
    `sdc-btn--${size}`,
    loading ? 'sdc-btn--loading' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className="sdc-spinner" aria-hidden />
      ) : leadingIcon ? (
        <Icon name={leadingIcon} />
      ) : null}
      {children}
      {trailingIcon ? <Icon name={trailingIcon} /> : null}
    </button>
  );
}
