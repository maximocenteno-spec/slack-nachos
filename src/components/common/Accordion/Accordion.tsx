import { useState, type ReactNode } from 'react';
import classNames from 'classnames';
import Icon from '../Icon/Icon';
import styles from './Accordion.classes';

export interface AccordionProps {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  /** Changing this value opens the section, including after the user collapsed it. */
  openSignal?: number;
  className?: string;
  children?: ReactNode;
}

const Accordion = ({
  title,
  meta,
  actions,
  defaultOpen = true,
  openSignal,
  className,
  children,
}: AccordionProps) => {
  const [open, setOpen] = useState(defaultOpen);
  const [seenSignal, setSeenSignal] = useState(openSignal);
  if (openSignal !== undefined && openSignal !== seenSignal) {
    setSeenSignal(openSignal);
    setOpen(true);
  }

  return (
    <section className={classNames(styles.root, open && styles.open, className)}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.chevron}>
            <Icon name="chevron-down" size="sm" />
          </span>
          <span className={styles.title}>{title}</span>
        </button>
        {meta && <span className={styles.meta}>{meta}</span>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {open && <div className={styles.body}>{children}</div>}
    </section>
  );
};

export default Accordion;
