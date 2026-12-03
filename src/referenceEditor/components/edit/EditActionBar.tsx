import { Button } from '../ui';
import { SaveStateIndicator } from './SaveStateIndicator';
import type { SaveState } from '../../stores/editDraftStore';

export interface EditActionBarProps {
  state: SaveState;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  validationMessage?: string;
  onUndo: () => void;
  onRedo: () => void;
  onDiscard: () => void;
  onSave: () => void;
}
export default function EditActionBar({ state, dirty, canUndo, canRedo, validationMessage, onUndo, onRedo, onDiscard, onSave }: EditActionBarProps) {
  const saving = state === 'saving';
  return <section className="edit-floating-bar" aria-label="Editing actions">
    <div className="edit-floating-context">
      <div className="edit-floating-context-line">
        <SaveStateIndicator state={state} onRetry={onSave} />
      </div>
      {validationMessage && <span className="edit-floating-validation" role="alert">{validationMessage}</span>}
    </div>
    <div className="edit-floating-actions">
      <div className="edit-floating-history">
        <Button variant="outline" leadingIcon="undo" disabled={!canUndo || saving} onClick={onUndo}>Undo</Button>
        <Button variant="outline" className="edit-redo-button" leadingIcon="undo" disabled={!canRedo || saving} onClick={onRedo}>Redo</Button>
      </div>
      <div className="edit-floating-commit">
        <Button variant="outline" disabled={!dirty || saving} onClick={onDiscard}>Discard changes</Button>
        <Button className="edit-floating-save" leadingIcon="check" loading={saving} disabled={!dirty || saving} onClick={onSave}>Save changes</Button>
      </div>
    </div>
  </section>;
}
