import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../../../common/Icon/Icon';

export default function WorkspaceInfo({ title = 'Preloaded messages', children }: { title?: string; children?: ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const close = () => { setOpen(false); setPinned(false); };
  useLayoutEffect(() => {
    if (!open || !trigger.current || !popup.current) return;
    const anchor = trigger.current.getBoundingClientRect();
    const bounds = popup.current.getBoundingClientRect();
    setPosition({ left: Math.max(12, Math.min(anchor.right - bounds.width, window.innerWidth - bounds.width - 12)),
      top: anchor.bottom + 8 + bounds.height <= window.innerHeight - 12 ? anchor.bottom + 8 : Math.max(12, anchor.top - bounds.height - 8) });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); close(); } };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { window.removeEventListener('resize', close); window.removeEventListener('scroll', close, true); document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <>
    <button ref={trigger} type="button" className="workspace-info-trigger" aria-label={`About ${title.toLowerCase()}`}
      aria-expanded={open} aria-controls={open ? id : undefined} aria-describedby={open ? id : undefined}
      onPointerEnter={() => setOpen(true)} onPointerLeave={() => { if (!pinned) setOpen(false); }}
      onFocus={() => setOpen(true)} onBlur={close}
      onClick={() => { if (pinned) close(); else { setOpen(true); setPinned(true); } }}>
      <Icon name="info" size="sm" />
    </button>
    {open && createPortal(<div ref={popup} id={id} role="tooltip" className="workspace-info-popover" style={position}>
      <strong>{title}</strong><p>{children ?? "Adds the background conversation that sets the scene before the demo. Existing demo progress is kept."}</p>
    </div>, document.body)}
  </>;
}
