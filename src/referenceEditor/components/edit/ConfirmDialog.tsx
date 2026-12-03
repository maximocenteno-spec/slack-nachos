import { useEffect, useId, useRef } from 'react';
import { Button, Text } from '../ui';

/**
 * Minimal confirm dialog for destructive Edit actions (discard, leave, delete).
 * Styled after slack-control-panel-v2's `common/Modal` (no leading icon, title +
 * description, right-aligned footer) — see `v2-alignment.css`.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Keep editing',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const restore = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      restore?.focus?.();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="sdc-dialog-backdrop sdc-dialog-backdrop--v2"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div ref={boxRef} className="sdc-dialog sdc-dialog--v2" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="sdc-dialog__head">
          <Text as="h2" variant="section-title" id={titleId} className="sdc-dialog__title">
            {title}
          </Text>
        </div>
        <div className="sdc-dialog__body">
          <Text as="p" variant="body">
            {body}
          </Text>
        </div>
        <div className="sdc-dialog__footer">
          <Button variant="outline" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
