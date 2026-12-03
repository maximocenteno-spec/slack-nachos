import type { ComponentPropsWithRef } from 'react';
import classNames from 'classnames';
import {
  BUTTON_ICON_SIZE,
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from '../Button/Button';
import shared from '../buttonShared.classes';
import Icon, { type IconName } from '../../Icon/Icon';
import Tooltip, { type TooltipPlacement } from '../../Tooltip/Tooltip';
import styles from './IconButton.classes';

export interface IconButtonProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'aria-label' | 'title' | 'children'
> {
  icon: IconName;
  label: string;
  tooltipPlacement?: TooltipPlacement;
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
}

const IconButton = ({
  icon,
  label,
  tooltipPlacement = 'top',
  variant = 'simple',
  color,
  size = 'md',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) => {
  const resolvedColor = color ?? (variant === 'filled' ? 'primary' : 'neutral');
  const buttonClassNames = classNames(
    shared.root,
    shared[size],
    shared[resolvedColor],
    shared[variant],
    styles.root,
    className,
  );

  return (
    <Tooltip label={label} placement={tooltipPlacement}>
      <button
        {...rest}
        type={type}
        aria-label={label}
        className={buttonClassNames}
      >
        <Icon name={icon} size={BUTTON_ICON_SIZE[size]} />
      </button>
    </Tooltip>
  );
};

export default IconButton;
