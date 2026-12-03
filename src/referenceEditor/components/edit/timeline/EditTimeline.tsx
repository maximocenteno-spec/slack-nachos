import EditPreloadedMessages from './EditPreloadedMessages';
import { authoredMessages, displayMessageNumber } from '../../../../utils/run';
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { OrderSaveContext } from '../MessageEditActions';
import { Button, Icon, Text } from '../../ui';
import { useEditDraftStore, draftChannelKeys } from '../../../stores/editDraftStore';
import { useShellStore } from '../../../stores/shellStore';
import { buildEditGroups, dependentsOf, draftPersonas, type EditGroup } from '../../../domain/editModel';
import { scrollBehavior } from '../../../domain/motion';
import { EditChannelGroup } from './EditChannelGroup';
import { ConfirmDialog } from '../ConfirmDialog';
import { MessageDragContext, type MessageDragControls } from './MessageDragContext';
import { reorderedIds } from '../../../domain/messageReorder';
import type { FieldError } from '../../../services/editService';

/**
 * The timeline editor: channel groups of message cards. It owns the cross-card
 * state — which channels are open (several at once; the first by default), which
 * message is expanded (one at a time), Reorder Mode, add channel, and the
 * delete-with-dependents confirm. Selection lives in the draft store so the
 * Preview panel reads the same signal. Nothing here sends to Slack.
 */
export interface EditTimelineProps {
  quickGuide?: ReactNode;
  errorsByMessage?: Record<string, FieldError[]>;
}

type PendingDelete = { id: number | string; seq: number; lines: string[] } | null;

export function EditTimeline({ errorsByMessage, quickGuide }: EditTimelineProps) {
  const draft = useEditDraftStore((s) => s.draft);
  const scenarioId = useEditDraftStore((s) => s.scenarioId);
  const selectedId = useEditDraftStore((s) => s.selectedMessageId);
  const setSelectedMessage = useEditDraftStore((s) => s.setSelectedMessage);
  const announce = useShellStore((s) => s.announce);

  const [expandedMessageId, setExpandedMessageId] = useState<number | string | null>(null);
  const [openChannels, setOpenChannels] = useState<Set<string> | null>(null);
  const [renameKey, setRenameKey] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [reordering, setReordering] = useState(false);
  const saveOrder = useContext(OrderSaveContext);
  const orderBeforeEdit = useRef<Array<number | string>>([]);
  const saving = useEditDraftStore(s => s.saveState === 'saving');
  const [draggedId, setDraggedId] = useState<number | string | null>(null);
  const [dropTarget, setDropTarget] = useState<MessageDragControls['target']>(null);
  const dragSource = useRef<{ id: number | string; scenarioId: string | null } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const endDrag = () => { dragSource.current = null; setDraggedId(null); setDropTarget(null); };
  const focusHandle = (id: number | string) => requestAnimationFrame(() => {
    const row = [...(editorRef.current?.querySelectorAll<HTMLElement>('[data-id]') ?? [])].find(el => el.dataset.id === String(id));
    row?.querySelector<HTMLButtonElement>('[data-drag-handle]')?.focus({ preventScroll: true });
  });
  const drag: MessageDragControls = {
    enabled: reordering, draggedId, target: dropTarget,
    start: (event, id) => {
      const store = useEditDraftStore.getState();
      if (!reordering || store.saveState === 'saving') { event.preventDefault(); return; }
      dragSource.current = { id, scenarioId: store.scenarioId };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('application/x-slack-demo-message', String(id));
      const row = event.currentTarget.closest<HTMLElement>('[data-id]');
      if (row) {
        const rect = row.getBoundingClientRect();
        event.dataTransfer.setDragImage(row, Math.max(0, event.clientX - rect.left), Math.max(0, event.clientY - rect.top));
      }
      setDraggedId(id); setDropTarget(null);
      announce('Dragging message. Drop above or below another message to change send order.');
    },
    over: (event, id) => {
      const source = dragSource.current;
      if (!reordering || !source || source.id === id || source.scenarioId !== useEditDraftStore.getState().scenarioId) return;
      event.preventDefault(); event.stopPropagation();
      event.dataTransfer.dropEffect = 'move';
      const rect = event.currentTarget.getBoundingClientRect();
      const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      setDropTarget(previous => previous?.id === id && previous.position === position ? previous : { id, position });
    },
    drop: (event, id) => {
      event.preventDefault(); event.stopPropagation();
      const source = dragSource.current;
      const store = useEditDraftStore.getState();
      const rect = event.currentTarget.getBoundingClientRect();
      const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      endDrag();
      if (!reordering || !source || source.scenarioId !== store.scenarioId || !store.draft || store.saveState === 'saving') return;
      const order = reorderedIds(authoredMessages(store.draft.messages).map(m => m.id ?? ''), source.id, id, position);
      if (!order) return;
      store.setMessageOrder(order);
      store.setSelectedMessage(source.id);
      announce(`Moved message to position ${order.indexOf(source.id) + 1}. Save changes to apply the new order.`);
      focusHandle(source.id);
    },
    end: endDrag,
    key: (event, id) => {
      if (!reordering) return;
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault(); event.stopPropagation();
      const store = useEditDraftStore.getState();
      if (!store.draft || store.saveState === 'saving') return;
      const ids = authoredMessages(store.draft.messages).map(m => m.id ?? '');
      const at = ids.indexOf(id);
      const to = at + (event.key === 'ArrowUp' ? -1 : 1);
      if (at < 0 || to < 0 || to >= ids.length) return;
      const order = reorderedIds(ids, id, ids[to], to < at ? 'before' : 'after');
      if (!order) return;
      store.setMessageOrder(order); store.setSelectedMessage(id);
      announce(`Moved message to position ${to + 1}. Save changes to apply the new order.`);
      focusHandle(id);
    },
  };


  const groups = useMemo(() => buildEditGroups(draft), [draft]);
  const channelKeys = useMemo(() => draftChannelKeys(draft), [draft]);
  const personas = useMemo(() => draftPersonas(draft), [draft]);
  const metadata = draft?.metadata ?? {};
  const personaTypes = metadata.personaTypes ?? {};
  const mentionNames = metadata.userNames ?? {};
  const messages = draft?.messages ?? [];

  // First channel open by default (per scenario).
  useEffect(() => {
    setOpenChannels(null);
    setExpandedMessageId(null);
  }, [scenarioId]);
  const open = openChannels ?? new Set(groups[0] ? [groups[0].key] : []);

  const setChannelOpen = useCallback((key: string, value: boolean) => {
    setOpenChannels((prev) => {
      const base = prev ?? new Set(groups[0] ? [groups[0].key] : []);
      const next = new Set(base);
      if (value) next.add(key);
      else next.delete(key);
      return next;
    });
  }, [groups]);

  // Follow external selection (duplicate, add, jump-to-issue): make sure its channel is open.
  useEffect(() => {
    if (selectedId == null) return;
    const group = groups.find((g) => g.items.some((i) => (i.step.id ?? '') === selectedId));
    if (group && !open.has(group.key)) setChannelOpen(group.key, true);
    // Re-run when blocks are recomputed too: a move can put the selected message
    // into a new block, which should stay open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, groups]);

  const focusMessage = (id: number | string) => {
    setSelectedMessage(id);
    setExpandedMessageId(id);
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(`[data-id="${String(id)}"]`)
        ?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
    });
  };

  // Stable so each card's outside-click listener doesn't re-subscribe every render.
  const closeMessage = useCallback((id: number | string) => {
    setExpandedMessageId((prev) => (prev === id ? null : prev));
  }, []);

  const toggleMessage = (id: number | string) => {
    setSelectedMessage(id);
    setExpandedMessageId((prev) => (prev === id ? null : id));
  };

  /** Add to a block: right after its last message (same channel); empty block → end of the sequence. */
  const addMessage = (group: EditGroup) => {
    const store = useEditDraftStore.getState();
    const last = group.items[group.items.length - 1]?.step;
    let id: number | null;
    if (last?.id != null) {
      id = store.addMessageAfter(last.id);
    } else {
      const speaker = [...messages].reverse().find((m) => m.channel === group.channelKey && m.user);
      id = store.addMessage(group.channelKey, speaker?.user ? { user: speaker.user } : {});
    }
    setChannelOpen(group.key, true);
    if (id != null) focusMessage(id);
    announce(`Added a message to ${group.label}.`);
  };

  const addMessageAfter = (afterId: number | string) => {
    const id = useEditDraftStore.getState().addMessageAfter(afterId);
    if (id != null) focusMessage(id);
    announce('Added a message after it.');
  };

  const duplicateMessage = (id: number | string) => {
    const store = useEditDraftStore.getState();
    store.duplicateMessage(id);
    const copy = useEditDraftStore.getState().selectedMessageId;
    if (copy != null) focusMessage(copy);
    announce('Duplicated the message.');
  };

  const deleteNow = (id: number | string, seq: number) => {
    useEditDraftStore.getState().removeMessage(id);
    if (selectedId === id) setSelectedMessage(null);
    if (expandedMessageId === id) setExpandedMessageId(null);
    announce(`Deleted message #${seq}. Undo with ⌘Z, or Discard changes.`);
  };

  const requestDelete = (id: number | string) => {
    const index = messages.findIndex((m) => (m.id ?? '') === id);
    const seq = displayMessageNumber(messages, index);
    const { replies, chainedFollower } = dependentsOf(messages, id);
    const lines: string[] = [];
    if (replies.length) {
      lines.push(
        `${replies.length === 1 ? 'Message' : 'Messages'} ${replies.map((n) => `#${n}`).join(', ')} ${
          replies.length === 1 ? 'is a thread reply' : 'are thread replies'
        } to it and will lose their parent.`,
      );
    }
    if (chainedFollower != null) {
      lines.push(`Message #${chainedFollower} is chained to it and will then chain to the message before it.`);
    }
    if (lines.length) setPendingDelete({ id, seq, lines });
    else deleteNow(id, seq);
  };

  const addChannel = () => {
    const store = useEditDraftStore.getState();
    const existing = new Set(draftChannelKeys(store.draft));
    let n = 1;
    let key = 'new-channel';
    while (existing.has(key)) key = `new-channel-${++n}`;
    store.addChannel(key, `LOCAL-${n}`);
    setChannelOpen(`${key}:empty`, true);
    setRenameKey(key);
    announce(`Added channel #${key}. Type a name.`);
  };

  // ---------------------------------------------------------------------------
  // Reorder Mode enables dragging and arrow controls together.
  // The timeline is ONE global send order; groups are consecutive runs of it.
  //  - Message ↑/↓: swap with the previous / next message in the GLOBAL order
  //    (it keeps its channel). Crossing a block boundary therefore splits or
  //    merges blocks — grouping is recomputed from the new order.
  //  - Block ↑/↓: swap the whole block with the neighbouring block; messages
  //    inside keep their relative order. Adjacent blocks of the same channel
  //    merge automatically.
  // Every move is one undoable draft change; Done does NOT save.
  // ---------------------------------------------------------------------------
  const flatIds = useMemo<Array<number | string>>(() => authoredMessages(messages).map((m) => m.id ?? ''), [messages]);
  const canMove = (id: number | string, direction: -1 | 1): boolean => {
    const at = flatIds.indexOf(id);
    return at >= 0 && at + direction >= 0 && at + direction < flatIds.length;
  };
  const moveStep = (id: number | string, direction: -1 | 1) => {
    if (!canMove(id, direction)) return;
    const at = flatIds.indexOf(id);
    const next = [...flatIds];
    [next[at], next[at + direction]] = [next[at + direction]!, next[at]!];
    useEditDraftStore.getState().setMessageOrder(next);
    setSelectedMessage(id);
    announce(`Moved message to position ${at + direction + 1}.`);
    requestAnimationFrame(() => {
      const row = document.querySelector<HTMLElement>(`[data-id="${String(id)}"]`);
      row?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
      const same = row?.querySelector<HTMLButtonElement>(`[data-move="${direction < 0 ? 'up' : 'down'}"]`);
      const other = row?.querySelector<HTMLButtonElement>(`[data-move="${direction < 0 ? 'down' : 'up'}"]`);
      (same && !same.disabled ? same : other)?.focus();
    });
  };
  const blocks = useMemo(() => groups.filter((g) => g.items.length > 0), [groups]);
  const canMoveGroup = (key: string, direction: -1 | 1): boolean => {
    const at = blocks.findIndex((g) => g.key === key);
    return at >= 0 && at + direction >= 0 && at + direction < blocks.length;
  };
  const moveGroup = (key: string, direction: -1 | 1) => {
    if (!canMoveGroup(key, direction)) return;
    const at = blocks.findIndex((g) => g.key === key);
    const order = blocks.map((g) => g.items.map((i) => i.step.id ?? ''));
    [order[at], order[at + direction]] = [order[at + direction]!, order[at]!];
    useEditDraftStore.getState().setMessageOrder(order.flat());
    announce(`Moved ${blocks[at]!.label} block ${direction < 0 ? 'up' : 'down'}.`);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-group="${key}"]`);
      el?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
      const same = el?.querySelector<HTMLButtonElement>(`[data-group-move="${direction < 0 ? 'up' : 'down'}"]`);
      const other = el?.querySelector<HTMLButtonElement>(`[data-group-move="${direction < 0 ? 'down' : 'up'}"]`);
      (same && !same.disabled ? same : other)?.focus();
    });
  };
  const startReorder = () => {
    orderBeforeEdit.current = authoredMessages(useEditDraftStore.getState().draft?.messages ?? []).map(m => m.id ?? '');
    setExpandedMessageId(null);
    // Every block is shown open while reordering (see `expanded` below).
    setReordering(true);
    announce('Reorder mode. Drag a message or use the arrows, then Save order.');
  };
  const finishReorder = () => {
    if (useEditDraftStore.getState().saveState === 'saving') return;
    endDrag();
    useEditDraftStore.getState().setMessageOrder(orderBeforeEdit.current);
    setReordering(false);
    announce('Reordering canceled.');
  };
  useEffect(() => {
    if (!reordering) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"]')) finishReorder();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reordering]);

  const clearRename = useCallback(() => setRenameKey(null), []);

  if (!draft) return null;

  return (
    <MessageDragContext.Provider value={drag}>
    <div ref={editorRef}
      className={`sdc-edit-timeline${reordering ? ' sdc-edit-timeline--reordering' : ''}`}
      role="region"
      aria-label="Timeline editor"
    >
      {reordering ? (
        // Compact one-row toolbar, same height as the normal "Channels" row (no layout shift).
        <div className="sdc-edit-listbar sdc-edit-listbar--reorder" role="status">
          <span className="sdc-edit-listbar__reorder-text">
            <Icon name="reorder" size="sm" />
            <span className="sdc-edit-listbar__reorder-label">Reordering</span>
            <span className="sdc-edit-listbar__hint">Drag messages or use the arrows to reorder.</span>
          </span>
          <div className="sdc-edit-listbar__actions">
          <Button variant="outline" size="sm" disabled={saving} onClick={finishReorder}>Cancel</Button>
          <Button size="sm" leadingIcon="check" loading={saving} onClick={async () => {
            if (await saveOrder()) { endDrag(); setReordering(false); announce('Message order saved.'); }
            else if (useEditDraftStore.getState().saveState === 'clean') setReordering(false);
          }}>Save order</Button><span className="timeline-control-divider" aria-hidden="true" />{quickGuide}</div>
        </div>
      ) : (
        <div className="sdc-edit-listbar">
          <Text as="h2" variant="section-title" className="sdc-edit-listbar__label">
            Channels
          </Text>
          <div className="sdc-edit-listbar__actions">
            <Button variant="outline" size="sm" leadingIcon="reorder" onClick={startReorder} disabled={flatIds.length < 2}>
              Reorder
            </Button>
            <Button variant="outline" size="sm" leadingIcon="plus" onClick={addChannel}>
              Add channel
            </Button>
            <span className="timeline-control-divider" aria-hidden="true" />{quickGuide}
          </div>
        </div>
      )}

      <EditPreloadedMessages errorsByMessage={errorsByMessage} />
      {groups.length === 0 ? (
        <div className="sdc-edit-placeholder" role="note">
          <Icon name="hash" />
          <Text variant="supporting">No channels yet. Add a channel to start building the timeline.</Text>
        </div>
      ) : (
        <ol className="sdc-edit-groups">
          {groups.map((group) => (
            <EditChannelGroup
              key={group.key}
              group={group}
              expanded={reordering || open.has(group.key)}
              onToggleExpanded={() => setChannelOpen(group.key, !open.has(group.key))}
              startRenaming={renameKey === group.channelKey}
              onRenameStarted={clearRename}
              selectedId={selectedId}
              expandedMessageId={expandedMessageId}
              errorsByMessage={errorsByMessage}
              messages={messages}
              metadata={metadata}
              personas={personas}
              personaTypes={personaTypes}
              mentionNames={mentionNames}
              channelKeys={channelKeys}
              reordering={reordering}
              canMove={canMove}
              onMoveStep={moveStep}
              canMoveGroup={(direction) => canMoveGroup(group.key, direction)}
              onMoveGroup={(direction) => moveGroup(group.key, direction)}
              onAddMessage={addMessage}
              onRenameChannel={(oldKey, newKey) => {
                useEditDraftStore.getState().renameChannelKey(oldKey, newKey);
                setOpenChannels((prev) => {
                  const next = new Set(prev ?? open);
                  for (const k of [...next]) {
                    if (k.startsWith(`${oldKey}:`)) {
                      next.delete(k);
                      next.add(`${newKey}:${k.slice(oldKey.length + 1)}`);
                    }
                  }
                  return next;
                });
                announce(`Renamed #${oldKey} to #${newKey}.`);
              }}
              onDeleteChannel={(key) => {
                useEditDraftStore.getState().removeChannel(key);
                announce(`Deleted channel #${key}.`);
              }}
              onToggleMessage={toggleMessage}
              onCloseMessage={closeMessage}
              onDuplicateMessage={duplicateMessage}
              onAddMessageAfter={addMessageAfter}
              onDeleteMessage={requestDelete}
            />
          ))}
        </ol>
      )}

      <ConfirmDialog
        open={pendingDelete != null}
        title={`Delete message #${pendingDelete?.seq ?? ''}?`}
        body={pendingDelete?.lines.join(' ') ?? ''}
        confirmLabel="Delete message"
        cancelLabel="Keep it"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteNow(pendingDelete.id, pendingDelete.seq);
          setPendingDelete(null);
        }}
      />
    </div>
    </MessageDragContext.Provider>
  );
}
