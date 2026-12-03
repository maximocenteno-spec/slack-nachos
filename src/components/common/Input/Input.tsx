import type { ComponentPropsWithRef } from 'react';
import classNames from 'classnames';
import Icon, { type IconName, type IconSize } from '../Icon/Icon';
import styles from './Input.classes';

export type InputSize = 'sm' | 'md';
export type InputType = 'text' | 'number' | 'search';

const ICON_SIZE: Record<InputSize, IconSize> = {
  sm: 'sm',
  md: 'md',
};

export interface InputProps extends Omit<ComponentPropsWithRef<'input'>, 'size' | 'type'> {
  size?: InputSize;
  type?: InputType;
  leadingIcon?: IconName;
}

const Input = ({ size = 'md', type = 'text', leadingIcon, className, ...rest }: InputProps) => (
  <span className={classNames(styles.root, styles[size], className)}>
    {leadingIcon && (
      <span className={styles.icon}>
        <Icon name={leadingIcon} size={ICON_SIZE[size]} />
      </span>
    )}
    <input {...rest} type={type} className={styles.input} />
  </span>
);

export default Input;
