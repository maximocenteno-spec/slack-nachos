import { useCallback, useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';
import styles from './Tooltip.classes';

export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left';
export type TooltipVariant = 'default' | 'rich';

export interface TooltipProps {
  label: ReactNode;
  tooltipClassName?: string;
  placement?: TooltipPlacement;
  variant?: TooltipVariant;
  offset?: number;
  anchorSelector?: string;
  children: ReactNode;
}

const SHOW_DELAY_MS = 300;

interface Point {
  x: number;
  y: number;
}

interface Position extends Point {
  container: Element;
}

const anchorPoint = (rect: DOMRect, placement: TooltipPlacement): Point => {
  switch (placement) {
    case 'right':
      return { x: rect.right, y: rect.top + rect.height / 2 };
    case 'bottom':
      return { x: rect.left + rect.width / 2, y: rect.bottom };
    case 'left':
      return { x: rect.left, y: rect.top + rect.height / 2 };
    case 'top':
    default:
      return { x: rect.left + rect.width / 2, y: rect.top };
  }
};

const Tooltip = ({ label, tooltipClassName, placement = 'top', variant = 'default', offset, anchorSelector, children }: TooltipProps) => {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [position, setPosition] = useState<Position | null>(null);

  const hide = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setPosition(null);
  }, []);

  const show = () => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const trigger = wrapperRef.current?.firstElementChild;
      if (!trigger) return;
      const point = anchorPoint(trigger.getBoundingClientRect(), placement);
      const edge = anchorSelector ? trigger.closest(anchorSelector)?.getBoundingClientRect() : null;
      if (edge && placement === 'right') point.x = edge.right;
      if (edge && placement === 'left') point.x = edge.left;
      setPosition({
        ...point,
        container: trigger.closest('dialog') ?? document.body,
      });
    }, SHOW_DELAY_MS);
  };

  useEffect(() => {
    if (!position) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [position, hide]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return (
    <span
      ref={wrapperRef}
      className={styles.wrapper}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      onPointerDown={hide}
    >
      {children}
      {position &&
        createPortal(
          <span
            role="tooltip"
            className={classNames(styles.tooltip, styles[variant], styles[placement], tooltipClassName)}
            style={{ left: position.x, top: position.y, ...(offset != null ? { '--tooltip-offset': `${offset}px` } : {}) } as CSSProperties}
          >
            {label}
          </span>,
          position.container,
        )}
    </span>
  );
};

export default Tooltip;
