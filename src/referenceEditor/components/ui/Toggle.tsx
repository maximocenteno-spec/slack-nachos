import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface ToggleProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Visible label text (e.g. "Send automatically"). */
  label: ReactNode;
  /** Hide the visible label but keep it accessible via aria-label. */
  hideLabel?: boolean;
}

/**
 * A labeled switch built on a real checkbox input, so it is keyboard-operable
 * (Space toggles) and shows the focus ring on the track. Presentational: the
 * caller owns `checked` / `onChange`.
 */
export function Toggle({ label, hideLabel = false, id, className, ...rest }: ToggleProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const classes = ['sdc-toggle', className].filter(Boolean).join(' ');
  const ariaLabel = hideLabel && typeof label === 'string' ? label : undefined;

  return (
    <label className={classes} htmlFor={inputId}>
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        className="sdc-toggle__input"
        aria-label={ariaLabel}
        {...rest}
      />
      <span className="sdc-toggle__track">
        <span className="sdc-toggle__thumb" />
      </span>
      {hideLabel ? null : <span>{label}</span>}
    </label>
  );
}
