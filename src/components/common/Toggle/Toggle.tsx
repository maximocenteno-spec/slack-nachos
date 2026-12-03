import type { ComponentPropsWithRef, ReactNode } from 'react';
import classNames from 'classnames';
import styles from './Toggle.classes';

export interface ToggleProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label?: ReactNode;
}

const Toggle = ({ label, className, ...rest }: ToggleProps) => (
  <label className={classNames(styles.root, className)}>
    <span className={styles.control}>
      <input {...rest} type="checkbox" className={styles.input} />
      <span className={styles.thumb} />
    </span>
    {label && <span>{label}</span>}
  </label>
);

export default Toggle;
