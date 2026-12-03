import type { ComponentPropsWithRef } from 'react';
import classNames from 'classnames';
import Icon, { type IconName, type IconSize } from '../../Icon/Icon';
import shared from '../buttonShared.classes';
import styles from './Button.classes';

export type ButtonVariant = 'filled' | 'outlined' | 'simple';
export type ButtonColor = 'primary' | 'secondary' | 'neutral' | 'teal' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export const BUTTON_ICON_SIZE: Record<ButtonSize, IconSize> = {
  xs: 'sm',
  sm: 'sm',
  md: 'md',
  lg: 'lg',
};

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
  fullWidth?: boolean;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
}

const Button = ({
  variant = 'filled',
  color,
  size = 'md',
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) => {
  const resolvedColor = color ?? (variant === 'filled' ? 'primary' : 'neutral');
  const buttonClassNames = classNames(
    shared.root,
    shared[size],
    shared[resolvedColor],
    shared[variant],
    styles.root,
    styles[size],
    fullWidth && styles.fullWidth,
    className,
  );

  return (
    <button
      {...rest}
      type={type}
      className={buttonClassNames}
    >
      {leadingIcon && <Icon name={leadingIcon} size={BUTTON_ICON_SIZE[size]} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size={BUTTON_ICON_SIZE[size]} />}
    </button>
  );
};

export default Button;
