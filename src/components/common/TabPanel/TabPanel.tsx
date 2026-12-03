import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import classNames from 'classnames';
import styles from './TabPanel.classes';

export interface TabItem {
  label: ReactNode;
  content: ReactNode;
}

export interface TabPanelProps {
  tabs: TabItem[];
  activeIndex: number;
  onChange: (index: number) => void;
  ariaLabel?: string;
  className?: string;
}

// Inactive panels stay mounted (hidden) so each keeps its scroll position.
const TabPanel = ({ tabs, activeIndex, onChange, ariaLabel, className }: TabPanelProps) => {
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const tabId = (index: number) => `${baseId}-tab-${index}`;
  const panelId = (index: number) => `${baseId}-panel-${index}`;

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    onChange(next);
    tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowDown: activeIndex + 1,
      ArrowLeft: activeIndex - 1,
      ArrowUp: activeIndex - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    focusTab(next);
  };

  return (
    <div className={classNames(styles.root, className)}>
      <div className={styles.list} role="tablist" aria-label={ariaLabel}>
        {tabs.map((tab, index) => {
          const selected = index === activeIndex;
          const tabClassName = classNames(styles.tab, selected && styles.active);
          return (
            <button
              key={index}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={tabId(index)}
              aria-selected={selected}
              aria-controls={panelId(index)}
              tabIndex={selected ? 0 : -1}
              className={tabClassName}
              onClick={() => onChange(index)}
              onKeyDown={onKeyDown}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab, index) => (
        <div
          key={index}
          role="tabpanel"
          id={panelId(index)}
          aria-labelledby={tabId(index)}
          className={styles.panel}
          hidden={index !== activeIndex}
          tabIndex={0}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
};

export default TabPanel;
