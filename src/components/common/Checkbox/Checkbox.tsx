import type { ComponentPropsWithRef, ReactNode } from 'react';
import classNames from 'classnames';
import Icon from '../Icon/Icon';
import styles from './Checkbox.classes';

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label?: ReactNode;
}

const Checkbox = ({ label, className, ...rest }: CheckboxProps) => (
  <label className={classNames(styles.root, className)}>
    <span className={styles.control}>
      <input {...rest} type="checkbox" className={styles.input} />
      <span className={styles.check}>
        <Icon name="check" size="sm" />
      </span>
    </span>
    {label && <span>{label}</span>}
  </label>
);

export default Checkbox;
