import { useLayoutEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';
import Icon from '../../../../common/Icon/Icon';
import { useLogWindowStore } from './logWindowStore';
import { LogConsole } from './ExecutionLog';
import { fitLogPanel, resizeLogPanel, type LogPanelRect } from './logPanelGeometry';

/** An app-level log stays mounted across mode/page changes and inside the workspace. */
export default function LogPopout() {
  const open = useLogWindowStore(state => state.isOpen);
  const focusRequest = useLogWindowStore(state => state.focusRequest);
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const positioned = useRef(false);
  const gesture = useRef<{ mode: 'move' | 'resize'; x: number; y: number; rect: LogPanelRect } | null>(null);
  const [rect, setRect] = useState<LogPanelRect>({ left: 0, top: 0, width: 640, height: 420 });
  const bounds = () => ({ width: layer.current?.clientWidth ?? 1, height: layer.current?.clientHeight ?? 1 });
  useLayoutEffect(() => {
    if (!open || !layer.current) return;
    const measure = () => {
      const area = bounds();
      setRect(current => {
        const next = fitLogPanel(current, area);
        if (!positioned.current) { next.left = Math.max(0, area.width - next.width); positioned.current = true; }
        return current.left === next.left && current.top === next.top && current.width === next.width && current.height === next.height ? current : next;
      });
    };
    measure();
    panel.current?.focus({ preventScroll: true });
    const observer = new ResizeObserver(measure);
    observer.observe(layer.current);
    return () => { observer.disconnect(); gesture.current = null; };
  }, [open, focusRequest]);
  const start = (event: PointerEvent<HTMLElement>, mode: 'move' | 'resize') => {
    if (event.button !== 0 || (mode === 'move' && (event.target as HTMLElement).closest('button, a, input'))) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { mode, x: event.clientX, y: event.clientY, rect };
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const active = gesture.current;
    if (!active) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    setRect(active.mode === 'resize' ? resizeLogPanel(active.rect, dx, dy, bounds()) : fitLogPanel({ ...active.rect, left: active.rect.left + dx, top: active.rect.top + dy }, bounds()));
  };
  const end = () => { gesture.current = null; };
  const keyboard = (event: KeyboardEvent<HTMLElement>, resize = false) => {
    if ((event.target as HTMLElement).closest('button') && !resize) return;
    const delta = event.shiftKey ? 32 : 16;
    const direction: Record<string, [number, number]> = { ArrowLeft: [-delta, 0], ArrowRight: [delta, 0], ArrowUp: [0, -delta], ArrowDown: [0, delta] };
    const offset = direction[event.key];
    if (!offset) return;
    event.preventDefault(); event.stopPropagation();
    setRect(current => resize ? resizeLogPanel(current, offset[0], offset[1], bounds()) : fitLogPanel({ ...current, left: current.left + offset[0], top: current.top + offset[1] }, bounds()));
  };
  return open ? <div ref={layer} className="log-popout-layer">
    <div ref={panel} role="dialog" aria-modal="false" aria-label="Floating execution log" tabIndex={-1}
      className="developer-inspector log-popout-inspector log-floating-panel"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
      <LogConsole detached headerProps={{ tabIndex: 0, role: 'group', 'aria-label': 'Move log panel. Drag or use arrow keys.',
        onPointerDown: event => start(event, 'move'), onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
        onKeyDown: event => keyboard(event) }} />
      <footer className="log-floating-footer"><span>Drag the header to move</span>
        <button type="button" aria-label="Resize log panel. Drag or use arrow keys." title="Drag to resize" className="log-panel-resize"
          onPointerDown={event => start(event, 'resize')} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
          onKeyDown={event => keyboard(event, true)}><Icon name="expand" size="sm" /></button>
      </footer>
    </div>
  </div> : null;
}
