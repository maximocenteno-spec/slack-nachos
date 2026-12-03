import { create } from 'zustand';
import type { Scenario } from '@shared/types';
import { useEditDraftStore } from './editDraftStore';
import { diffHistory, historySnapshot, historyScope, historyFieldLabel, historyOrderChanges, undoHistoryPatches, type EditPatch, type OrderChange } from '../domain/editHistory';
import { validateTimeline } from '../services/editService';

export interface EditHistoryEntry {
  id: number;
  time: number;
  kind: 'change' | 'save' | 'undo';
  scope: string;
  messageId?: number | string;
  summary: string;
  patches: EditPatch[];
  undone?: boolean;
  orderChanges?: OrderChange[];
}
let sequence = 0;
let suppress = false;
const LIMIT = 100;
const groupKey = (patches: EditPatch[]) => JSON.stringify(patches.map(p => JSON.stringify(p.path)).sort());
export function restorableEntry(entry: EditHistoryEntry, draft: Scenario | null): Scenario | null {
  if (!draft || entry.kind !== 'change' || entry.undone || entry.patches.every(p => p.beforeExists === p.afterExists && JSON.stringify(p.before) === JSON.stringify(p.after))) return null;
  const restored = undoHistoryPatches(draft, entry.patches);
  if (!restored) return null;
  // Do not introduce broken replies, invalid IDs, or missing destinations.
  const oldErrors = new Set(validateTimeline(draft).errors.map(e => `${e.messageId}:${e.field}:${e.message}`));
  const introduced = validateTimeline(restored).errors.some(e => ['reference', 'order'].includes(e.field) && !oldErrors.has(`${e.messageId}:${e.field}:${e.message}`));
  const removesUsedChannel = [...restored.messages, ...(restored.history ?? [])].some(m => m.channel && draft.metadata.channels?.[m.channel] && !restored.metadata.channels?.[m.channel]);
  return introduced || removesUsedChannel ? null : restored;
}
export const useEditHistoryStore = create<{ entries: EditHistoryEntry[]; undoEntry: (id: number) => boolean }>((set, get) => ({
  entries: [],
  undoEntry: id => {
    const entry = get().entries.find(item => item.id === id);
    const editor = useEditDraftStore.getState();
    if (!entry || editor.saveState === 'saving') return false;
    const restored = restorableEntry(entry, editor.draft);
    if (!restored) return false;
    suppress = true;
    try {
      editor.replaceDraft(restored);
      if (entry.messageId != null) editor.setSelectedMessage(entry.messageId);
    } finally { suppress = false; }
    set({ entries: [...get().entries.map(item => item.id === id ? { ...item, undone: true } : item),
      { id: ++sequence, time: Date.now(), kind: 'undo', scope: entry.scope, messageId: entry.messageId, summary: `Undid ${entry.summary.toLowerCase()}`, patches: [] },
    ].slice(-LIMIT) });
    return true;
  },
}));

useEditDraftStore.subscribe((state, previous) => {
  if (suppress) return;
  if (!state.draft || state.scenarioId !== previous.scenarioId || !previous.draft) {
    useEditHistoryStore.setState({ entries: [] });
    return;
  }
  const patches = diffHistory(historySnapshot(previous.draft), historySnapshot(state.draft));
  let entries = useEditHistoryStore.getState().entries;
  if (patches.length) {
    const scope = historyScope(patches, previous.draft, state.draft);
    const summary = [...new Set(patches.map(p => historyFieldLabel(p.path)))].join(', ');
    const last = entries[entries.length - 1];
    // Group consecutive typing into one undoable edit rather than one row per keystroke.
    const coalesce = last?.kind === 'change' && !last.undone && Date.now() - last.time < 1200 && groupKey(last.patches) === groupKey(patches);
    const entry: EditHistoryEntry = { id: coalesce ? last.id : ++sequence, time: Date.now(), kind: 'change', scope: scope.label, messageId: scope.messageId, summary, patches };
    if (coalesce) entry.patches = patches.map(p => ({ ...p, before: last.patches.find(old => JSON.stringify(old.path) === JSON.stringify(p.path))!.before, beforeExists: last.patches.find(old => JSON.stringify(old.path) === JSON.stringify(p.path))!.beforeExists }));
    entry.orderChanges = historyOrderChanges(entry.patches, previous.draft, state.draft);
    entries = [...(coalesce ? entries.slice(0, -1) : entries), entry];
  }
  if (previous.saveState === 'saving' && state.saveState !== 'saving' && state.saveState !== 'save-failed') {
    const savedPatches = state.savedRevision && previous.savedRevision ? diffHistory(historySnapshot(previous.savedRevision), historySnapshot(state.savedRevision)) : [];
    const scope = state.savedRevision && previous.savedRevision ? historyScope(savedPatches, previous.savedRevision, state.savedRevision) : { label: 'Demo', messageId: undefined };
    entries = [...entries, { id: ++sequence, time: Date.now(), kind: 'save', scope: scope.label, messageId: scope.messageId, summary: 'Changes saved', patches: [] }];
  }
  if (entries !== useEditHistoryStore.getState().entries) useEditHistoryStore.setState({ entries: entries.slice(-LIMIT) });
});
