import { useEffect, useId, useRef, useState } from 'react';
import Button, { type ButtonProps } from '../buttons/Button/Button';
import type { IconName } from '../Icon/Icon';
import Icon from '../Icon/Icon';
import styles from './DropdownMenu.classes';

export interface DropdownMenuItem {
  key: string;
  label: string;
  icon?: IconName;
  title?: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  /** Label of the trigger button. */
  label: string;
  items: DropdownMenuItem[];
  disabled?: boolean;
  triggerVariant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
}

const DropdownMenu = ({
  label,
  items,
  disabled = false,
  triggerVariant = 'outlined',
  size,
}: DropdownMenuProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.root} ref={rootRef}>
      <Button
        variant={triggerVariant}
        size={size}
        trailingIcon={open ? 'chevron-up' : 'chevron-down'}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        {label}
      </Button>
      {open && (
        <div className={styles.menu} role="menu" id={menuId}>
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              className={styles.item}
              disabled={item.disabled}
              title={item.title}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.icon && <Icon name={item.icon} size="md" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DropdownMenu;
