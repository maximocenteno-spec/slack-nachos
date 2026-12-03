import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button, IconButton, Icon, type IconName } from '../../ui';

/**
 * A small keyboard-accessible overflow menu (Ticket 008, E2). Used for both the
 * channel-group and message-row `⋮` menus. A real `<button>` trigger with
 * `aria-haspopup`/`aria-expanded` opens a `role="menu"` of `role="menuitem"`
 * buttons — never clickable divs (spec §10). Arrow keys move between items,
 * Escape closes and restores focus to the trigger, and an outside click closes.
 */
export interface OverflowItem {
  label: string;
  icon?: IconName;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** A tooltip shown when the item is disabled (explains why). */
  disabledReason?: string;
}

export interface OverflowMenuProps {
  label: string;
  items: OverflowItem[];
  icon?: IconName;
  /** Render a labelled button ("Manage ▾") instead of the ⋯ icon trigger. */
  buttonLabel?: string;
  /** Align the menu to the trigger's right (default) or left edge. */
  align?: 'right' | 'left';
}

export function OverflowMenu({ label, items, icon = 'more', buttonLabel, align = 'right' }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    // Focus the first enabled item on open.
    const first = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])');
    first?.focus();

    const onDocDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [open]);

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) {
      rootRef.current?.querySelector<HTMLElement>('button')?.focus();
    }
  };

  const onMenuKeyDown = (event: ReactKeyboardEvent) => {
    const focusables = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    const index = focusables.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusables[Math.min(index + 1, focusables.length - 1)]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusables[Math.max(index - 1, 0)]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusables[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      focusables[focusables.length - 1]?.focus();
    }
  };

  return (
    <div className="sdc-edit-overflow" ref={rootRef}>
      {buttonLabel ? (
        <Button
          variant="outline"
          size="sm"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="sdc-edit-overflow__button"
          onClick={() => setOpen((value) => !value)}
        >
          {buttonLabel}
          <Icon name="chevron-down" size="sm" />
        </Button>
      ) : (
        <IconButton
          icon={icon}
          label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((value) => !value)}
        />
      )}
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className={`sdc-edit-menu${align === 'left' ? ' sdc-edit-menu--left' : ''}`}
          ref={menuRef}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={[
                'sdc-edit-menu__item',
                item.tone === 'danger' ? 'sdc-edit-menu__item--danger' : null,
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={item.disabled}
              title={item.disabled ? item.disabledReason : undefined}
              onClick={() => {
                close(false);
                item.onSelect();
              }}
            >
              {item.icon ? <Icon name={item.icon} size="sm" /> : <span className="sdc-edit-menu__gap" />}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
