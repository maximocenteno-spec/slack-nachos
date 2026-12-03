import { useLayoutEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Keep onboarding above both workspace columns on every page. */
export default function WorkspaceQuickGuide({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setHost(document.getElementById('workspace-quick-guide-slot'));
  }, []);
  return host ? createPortal(children, host) : null;
}
