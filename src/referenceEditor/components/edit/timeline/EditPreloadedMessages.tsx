import { useMemo, useState, type ReactNode } from 'react';
import { useEditDraftStore, draftChannelKeys } from '../../../stores/editDraftStore';
import { draftPersonas } from '../../../domain/editModel';
import { buildTimelineLayout } from '../../../domain/timeline';
import { preloadedKey } from '../../../domain/messageDraft';
import { buildTimeline, type TimelineEntry, type TimelineRow } from '../../../../utils/timeline';
import { groupThreadEntries } from '../../../../utils/threadGroups';
import ThreadGroup from '../../../../components/Timeline/MessageCard/ThreadGroup';
import { EditMessageRow } from './EditMessageRow';
import { Icon } from '../../ui';
import type { FieldError } from '../../../services/editService';

export default function EditPreloadedMessages({ errorsByMessage }: { errorsByMessage?: Record<string, FieldError[]> }) {
  const draft = useEditDraftStore(s => s.draft);
  const selected = useEditDraftStore(s => s.selectedMessageId);
  const [expanded, setExpanded] = useState<string | null>(null);
  const history = draft?.history;
  const groups = useMemo(() => buildTimeline(history ?? [], (history ?? []).map(m => m.displayed ? 'sent' : 'pending'), false, true), [history]);
  const layouts = useMemo(() => buildTimelineLayout(history ?? []), [history]);
  if (!draft || !history?.length) return null;
  const renderRow = (row: TimelineRow) => {
    const key = preloadedKey(row.message.id ?? '');
    const layout = layouts.find(item => item.step === row.message)!;
    return <EditMessageRow key={key} preloaded errors={errorsByMessage?.[key]} layout={{ ...layout, displayNumber: row.displayNumber }} expanded={expanded === key} selected={selected === key}
      messages={history} metadata={draft.metadata} personas={draftPersonas(draft)} personaTypes={draft.metadata.personaTypes ?? {}} mentionNames={draft.metadata.userNames ?? {}} channelKeys={draftChannelKeys(draft)} chainedToAbove={false}
      onToggle={() => { useEditDraftStore.getState().setSelectedMessage(key); setExpanded(old => old === key ? null : key); }}
      onClose={() => setExpanded(old => old === key ? null : old)} onDuplicate={() => {}} onAddAfter={() => {}} onDelete={() => {}} />;
  };
  const renderEntries = (entries: TimelineEntry[]): ReactNode => groupThreadEntries(entries).map(entry => entry.kind === 'thread-group' ? <ThreadGroup key={entry.beat} rows={entry.rows} renderRow={renderRow} />
    : entry.kind === 'chain' ? <li key={entry.beat} className="linked-message-group"><span>Preloaded messages</span><ul>{renderEntries(entry.entries)}</ul></li>
    : entry.kind === 'row' ? renderRow(entry) : null);
  return <details className="edit-preloaded-messages" open>
    <summary><Icon name="clock" size="sm" /><strong>Preloaded messages</strong><span>{history.length} messages</span><Icon name="chevron-down" size="sm" /></summary>
    <div className="edit-preloaded-body"><p>Added by Setup history before the demo begins. Use the pencil to edit a message.</p>
      {groups.map(group => <section key={group.beat} aria-label={`Preloaded messages in ${group.label}`}><h4>{group.label}</h4><ul>{renderEntries(group.entries)}</ul></section>)}
    </div>
  </details>;
}
