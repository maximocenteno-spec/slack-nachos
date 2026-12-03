import { useState } from 'react';
import TabPanel from '../../../../components/common/TabPanel/TabPanel';
import { useEditDraftStore } from '../../../stores/editDraftStore';
import { useEditHistoryStore, restorableEntry } from '../../../stores/editHistoryStore';
import { historyFieldLabel, historyOrderChanges } from '../../../domain/editHistory';
import { Badge, Button, Icon } from '../../ui';
import { EditPreviewPanel } from './EditPreviewPanel';
import HistoryChange from './HistoryChange';

const valueLabel = (value: unknown, exists: boolean) => {
  if (!exists) return 'Not set';
  if (typeof value === 'string') return value || 'Empty';
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (Array.isArray(value)) return `${value.length} items`;
  if (value && typeof value === 'object') return 'Message settings';
  return String(value ?? 'Not set');
};
const editActionLabel = (patches: { path: string[]; beforeExists: boolean; afterExists: boolean }[]) => {
  const message = patches.find(p => p.path[0] === 'messages' && p.path.length === 2);
  if (message && !message.beforeExists) return 'Added message';
  if (message && !message.afterExists) return 'Deleted message';
  if (patches.some(p => p.path[0] === 'messageOrder')) return 'Reordered messages';
  const fields = new Set(patches.map(p => p.path[p.path.length - 1]));
  if (fields.size === 1) {
    if (fields.has('text')) return 'Edited message';
    if (fields.has('delay')) return 'Changed delay';
    if (fields.has('user')) return 'Changed sender';
    if (fields.has('channel')) return 'Changed channel';
    if (fields.has('name')) return 'Renamed demo';
  }
  return 'Updated message settings';
};
const HistoryTime = ({ time }: { time: number }) => <time dateTime={new Date(time).toISOString()}>{new Date(time).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>;

function EditHistoryPanel() {
  const entries = useEditHistoryStore(s => s.entries);
  const undoEntry = useEditHistoryStore(s => s.undoEntry);
  const draft = useEditDraftStore(s => s.draft);
  const saving = useEditDraftStore(s => s.saveState === 'saving');
  const [notice, setNotice] = useState('');
  return <div className="edit-history-panel">
    <p className="edit-history-help">Undo restores the draft. Save the message or order to apply it.</p>
    {notice && <p className="edit-history-notice" role="status">{notice}</p>}
    {!entries.length ? <div className="edit-history-empty"><Icon name="clock" /><strong>No edits yet</strong><p>Message edits, reordering, and saves will appear here. This log covers the current demo in this session.</p></div> :
      <ol className="edit-history-list" aria-label="Edit history, newest first">
        {[...entries].reverse().map(entry => {
          const canUndo = !saving && !!restorableEntry(entry, draft);
          const orderChanges = entry.orderChanges ?? (draft ? historyOrderChanges(entry.patches, draft, draft) : []);
          const target = draft?.messages.find(m => m.id === entry.messageId);
          const scope = /^Message \d+$/.test(entry.scope) && target
            ? `${(target.username || target.user || 'Message').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, letter => letter.toUpperCase())}${target.channel ? ` · #${target.channel}` : ''}`
            : entry.scope;
          if (entry.kind === 'save' || entry.kind === 'undo') return <li key={entry.id} className={`edit-history-checkpoint edit-history-checkpoint--${entry.kind}`}>
            <Icon name={entry.kind === 'save' ? 'check' : 'undo'} size="sm" />
            <div><strong>{entry.kind === 'save' ? 'Changes saved' : 'Change undone'}</strong><span>{scope} · <HistoryTime time={entry.time} /></span></div>
          </li>;
          return <li key={entry.id} className="edit-history-entry">
            <header className="edit-history-card-header"><strong>{scope}</strong><div>{editActionLabel(entry.patches)}<span aria-hidden="true"> · </span><HistoryTime time={entry.time} /></div></header>
            <div className="edit-history-entry-summary"><div className="edit-history-change-summary">
              {entry.patches.length ? <dl className="edit-history-inline-changes">{entry.patches.slice(0, 8).map((patch, index) => <div key={index}>
                {historyFieldLabel(patch.path) !== 'Text' && <dt>{historyFieldLabel(patch.path)}</dt>}
                <dd>{['messageOrder', 'historyOrder'].includes(patch.path[0] ?? '') && orderChanges.length ? <ul className="history-order-changes">{orderChanges.filter(move => move.key.startsWith(`${patch.path[0]}:`)).map(move => <li key={move.key}>
                  <strong>{move.label}</strong><span><span className="history-order-before">Message {move.before}</span><span aria-label="moved to"> → </span><span className="history-order-after">Message {move.after}</span></span>
                </li>)}</ul> : <HistoryChange before={valueLabel(patch.before, patch.beforeExists)} after={valueLabel(patch.after, patch.afterExists)} />}</dd>
              </div>)}</dl> : entry.summary}
              </div>
            </div>
            <footer className="edit-history-card-actions">
              {entry.undone ? <Badge tone="neutral">Undone</Badge> : <Button variant="outline" size="xs" leadingIcon="undo" disabled={!canUndo}
                title={!canUndo ? 'A newer edit or dependent message needs to be undone first.' : 'Restore these fields in the draft'} onClick={() => {
                  setNotice(undoEntry(entry.id) ? 'Change undone in the draft. Review and save to apply it.' : 'This change cannot be undone while newer edits depend on it.');
                }}>{orderChanges.length ? 'Undo reorder' : 'Undo edit'}</Button>}
            </footer>
            {entry.patches.length > 8 && <p className="edit-history-help">And {entry.patches.length - 8} more fields</p>}
          </li>;
        })}
      </ol>}
  </div>;
}

export default function EditRightPanel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scenarioId = useEditDraftStore(s => s.scenarioId);
  return <aside className="merged-editor-preview edit-right-panel" aria-label="Editing inspector" key={scenarioId}>
    <h3>{activeIndex === 0 ? 'Message preview' : 'Edit history'}</h3>
    <p>{activeIndex === 0 ? 'Your audience’s view · Updates as you edit' : 'Changes in this demo · This session'}</p>
    <TabPanel className="edit-inspector-tabs inspector-tabs" ariaLabel="Editing tools" activeIndex={activeIndex} onChange={setActiveIndex} tabs={[
      { label: 'Message preview', content: <EditPreviewPanel /> },
      { label: 'Edit history', content: <EditHistoryPanel /> },
    ]} />
  </aside>;
}
