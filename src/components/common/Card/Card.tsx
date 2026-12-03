import type { ComponentPropsWithRef } from 'react';
import classNames from 'classnames';
import styles from './Card.classes';

export type CardBackground = 'surface' | 'none';
export type CardPadding = 'none' | 'xs' | 'sm' | 'md' | 'lg';

export interface CardProps extends ComponentPropsWithRef<'div'> {
  background?: CardBackground;
  padding?: CardPadding;
  active?: boolean;
}

const Card = ({
  background = 'surface',
  padding = 'md',
  active = false,
  className,
  ...rest
}: CardProps) => {
  const cardClassNames = classNames(
    styles.root,
    background === 'none' && styles.transparent,
    padding !== 'none' && styles[padding],
    active && styles.active,
    className,
  );

  return (
    <div
      {...rest}
      className={cardClassNames}
    />
  );
};

export default Card;
