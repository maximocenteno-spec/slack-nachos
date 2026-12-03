import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from '../ui';

export default function MessageEditPopover({ anchor, messageId, onClose, children }: {
  anchor: RefObject<HTMLLIElement | null>; messageId: number | string; onClose: () => void; children: ReactNode;
}) {
  const titleId = useId();
  const frame = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [bounds, setBounds] = useState({ left: 0, top: 104, width: 0, height: 0 });
  useLayoutEffect(() => {
    const timeline = anchor.current?.closest<HTMLElement>('.merged-editor-timeline');
    if (!timeline) return;
    const measure = () => {
      const box = timeline.getBoundingClientRect();
      const header = document.querySelector('.run-header')?.getBoundingClientRect();
      const top = Math.max(16, (header?.bottom ?? 88) + 16);
      const left = Math.max(12, box.left);
      const width = Math.max(0, Math.min(box.width, window.innerWidth - left - 12));
      setBounds({ left, top, width, height: Math.max(0, window.innerHeight - top - 16) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(timeline);
    window.addEventListener('resize', measure);
    const workspace = timeline.closest('main')?.parentElement;
    workspace?.addEventListener('scroll', measure, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); workspace?.removeEventListener('scroll', measure); };
  }, [anchor]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      // Nested channel dialogs and menus handle their own Escape first.
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], .sdc-edit-menu, .sdc-emoji__popover, .merged-json-backdrop')) return;
      event.preventDefault(); event.stopPropagation(); closeRef.current();
    };
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
      requestAnimationFrame(() => {
        const card = [...document.querySelectorAll<HTMLElement>('.merged-editor-timeline .sdc-edit-row')].find(row => row.dataset.id === String(messageId));
        card?.querySelector<HTMLButtonElement>('.sdc-edit-row__editbtn button')?.focus({ preventScroll: true });
      });
    };
  }, [messageId]);
  useEffect(() => {
    if (!bounds.width) return;
    if (!frame.current?.contains(document.activeElement)) {
      const input = frame.current?.querySelector<HTMLElement>('textarea, [contenteditable="true"]') ?? frame.current?.querySelector<HTMLElement>('input, select, button');
      input?.focus({ preventScroll: true });
    }
  }, [bounds.width]);

  return createPortal(<div className="reference-message-editor slack-inspired message-edit-popover-layer" data-theme="ocean"
    style={{ left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height, visibility: bounds.width ? 'visible' : 'hidden' }}>
    <div className="message-edit-popover-shade" onClick={onClose} aria-hidden="true" />
    <div className="message-edit-popover-frame" ref={frame} role="dialog" aria-labelledby={titleId}>
      <header className="message-edit-popover-header"><div><h2 id={titleId}>Edit message</h2><p>Changes apply to this message only.</p></div><IconButton icon="close" label="Close message editor" onClick={onClose} /></header>
      <ul className="message-edit-popover-content">{children}</ul>
    </div>
  </div>, document.body);
}
