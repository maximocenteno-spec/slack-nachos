import { createContext, useContext } from 'react';
import { useEditDraftStore } from '../../stores/editDraftStore';
import { messageIsDirty } from '../../domain/messageDraft';
import { Badge, Button, Icon } from '../ui';

export const OrderSaveContext = createContext<() => Promise<boolean>>(async () => false);

export const MessageSaveContext = createContext<(id: number | string) => Promise<boolean>>(async () => false);

export default function MessageEditActions({ id, onClose }: { id: number | string; onClose: () => void }) {
  const draft = useEditDraftStore(s => s.draft);
  const saved = useEditDraftStore(s => s.savedRevision);
  const entries = useEditDraftStore(s => s.messageHistory[String(id)]);
  const saving = useEditDraftStore(s => s.saveState === 'saving');
  const save = useContext(MessageSaveContext);
  const dirty = messageIsDirty(draft, saved, id);
  return <footer className="message-edit-actions" aria-label="Message edit actions">
    <div className="message-edit-actions-status">{dirty ? <Badge tone="warning">Unsaved changes</Badge> : <span><Icon name="check" size="sm" />All changes saved</span>}</div>
    <div className="message-edit-action-buttons">
      <div className="message-edit-history">
        <Button variant="outline" size="sm" leadingIcon="undo" disabled={saving || !entries?.past.length} onClick={() => useEditDraftStore.getState().undoMessage(id)}>Undo</Button>
        <Button variant="outline" size="sm" className="message-edit-redo" leadingIcon="undo" disabled={saving || !entries?.future.length} onClick={() => useEditDraftStore.getState().redoMessage(id)}>Redo</Button>
      </div>
      <div className="message-edit-commit">
        <Button variant="outline" size="sm" disabled={saving} onClick={() => { useEditDraftStore.getState().discardMessage(id); onClose(); }}>{dirty ? 'Discard changes' : 'Close'}</Button>
        <Button size="sm" loading={saving} disabled={!dirty || saving} onClick={async () => { if (await save(id)) onClose(); }}>Save changes</Button>
      </div>
    </div>
  </footer>;
}
