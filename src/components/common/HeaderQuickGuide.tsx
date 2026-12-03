import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon/Icon';

export default function HeaderQuickGuide({ id, guideId, open, onOpen, onClose, targetId = 'header-quick-guide-slot', inline = false }: {
  id: string; guideId: string; open: boolean; onOpen: () => void; onClose: () => void; targetId?: string; inline?: boolean;
}) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (inline) return;
    const findHost = () => setHost(document.getElementById(targetId));
    findHost();
    const observer = new MutationObserver(findHost);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [targetId, inline]);
  const button = (
    <button type="button" id={id} className="run-guide-link" aria-expanded={open}
      aria-controls={open ? guideId : undefined} onClick={open ? onClose : onOpen}>
      <Icon name="info" size="sm" />Quick guide
    </button>
  );
  return inline ? button : host ? createPortal(button, host) : null;
}
