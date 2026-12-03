import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icon';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Visible label text (e.g. "Include chained steps"). */
  label: ReactNode;
}

/**
 * A labeled checkbox built on a real checkbox input — keyboard-operable and
 * showing the focus ring on its box. The check glyph comes from the shared
 * icon set. Presentational: the caller owns `checked` / `onChange`.
 */
export function Checkbox({ label, id, className, ...rest }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const classes = ['sdc-checkbox', className].filter(Boolean).join(' ');

  return (
    <label className={classes} htmlFor={inputId}>
      <input id={inputId} type="checkbox" className="sdc-checkbox__input" {...rest} />
      <span className="sdc-checkbox__box">
        <Icon name="check" />
      </span>
      <span>{label}</span>
    </label>
  );
}
