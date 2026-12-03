import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ScenarioMessage, ScenarioMetadata } from '@shared/types';
import { chainPredecessorIndex, type EditGroup } from '../../../domain/editModel';
import { Badge, Button, Icon, IconButton, Text } from '../../ui';
import { EditMessageRow } from './EditMessageRow';
import { OverflowMenu, type OverflowItem } from './OverflowMenu';
import { scrollBehavior } from '../../../domain/motion';
import { useMessageDrag } from './MessageDragContext';
import type { FieldError } from '../../../services/editService';

/**
 * A collapsible channel group. Header: chevron · #name · message
 * count · ⋯ (Add message / Rename channel / Delete channel). Several groups can
 * be open at once. Messages inside reorder with the same drag pattern; a drag
 * stays inside its channel (moving channels is done with the Channel field).
 */
export interface EditChannelGroupProps {
  group: EditGroup;
  expanded: boolean;
  onToggleExpanded: () => void;
  /** Open straight into rename (a just-added channel). */
  startRenaming: boolean;
  onRenameStarted: () => void;
  selectedId: number | string | null;
  expandedMessageId: number | string | null;
  errorsByMessage?: Record<string, FieldError[]>;
  messages: ScenarioMessage[];
  metadata: ScenarioMetadata;
  personas: string[];
  personaTypes: Record<string, string>;
  mentionNames: Record<string, string>;
  channelKeys: string[];
  /** Reorder Mode: arrows on every card, editing controls hidden. */
  reordering: boolean;
  canMove: (id: number | string, direction: -1 | 1) => boolean;
  onMoveStep: (id: number | string, direction: -1 | 1) => void;
  /** Reorder Mode: move this whole block one block up / down. */
  canMoveGroup: (direction: -1 | 1) => boolean;
  onMoveGroup: (direction: -1 | 1) => void;
  onAddMessage: (group: EditGroup) => void;
  onRenameChannel: (oldKey: string, newKey: string) => void;
  onDeleteChannel: (channelKey: string) => void;
  onToggleMessage: (id: number | string) => void;
  onCloseMessage: (id: number | string) => void;
  onDuplicateMessage: (id: number | string) => void;
  onAddMessageAfter: (id: number | string) => void;
  onDeleteMessage: (id: number | string) => void;
}

export function EditChannelGroup(props: EditChannelGroupProps) {
  const {
    group,
    expanded,
    onToggleExpanded,
    startRenaming,
    onRenameStarted,
    selectedId,
    expandedMessageId,
    errorsByMessage,
    messages,
    metadata,
    personas,
    personaTypes,
    mentionNames,
    channelKeys,
    reordering,
    canMove,
    onMoveStep,
    canMoveGroup,
    onMoveGroup,
    onAddMessage,
    onRenameChannel,
    onDeleteChannel,
    onToggleMessage,
    onCloseMessage,
    onDuplicateMessage,
    onAddMessageAfter,
    onDeleteMessage,
  } = props;

  const drag = useMessageDrag();
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(group.channelKey);
  const bodyId = `sdc-edit-group-${group.key}`;
  const renameRef = useRef<HTMLInputElement>(null);
  const revealRename = useRef(false);
  const isEmpty = group.items.length === 0;
  const isPlaceholderId = !!group.channelId?.startsWith('LOCAL-');

  useEffect(() => {
    if (startRenaming) {
      revealRename.current = true;
      setRenaming(true);
      onRenameStarted();
    }
  }, [startRenaming, onRenameStarted]);
  useEffect(() => {
    const input = renameRef.current;
    if (!renaming || !input) return;
    input.focus({ preventScroll: true });
    input.select();
    if (!revealRename.current) return;
    revealRename.current = false;
    const frame = requestAnimationFrame(() => {
      input.closest('.sdc-edit-group')?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [renaming]);
  useEffect(() => setNameDraft(group.channelKey), [group.channelKey]);

  const commitRename = () => {
    setRenaming(false);
    const next = nameDraft.trim().replace(/^#/, '');
    if (next && next !== group.channelKey && !channelKeys.includes(next)) onRenameChannel(group.channelKey, next);
    else setNameDraft(group.channelKey);
  };

  const menuItems: OverflowItem[] = [
    { label: 'Add message', icon: 'plus', onSelect: () => onAddMessage(group) },
    {
      label: 'Rename channel',
      icon: 'edit',
      disabled: !group.declared,
      disabledReason: 'Created during the demo — rename it on its “Open code channel” step',
      onSelect: () => setRenaming(true),
    },
    {
      label: 'Delete channel',
      icon: 'trash',
      tone: 'danger',
      disabled: !isEmpty || !group.declared,
      disabledReason: 'Move or delete its messages first',
      onSelect: () => onDeleteChannel(group.channelKey),
    },
  ];

  return (
    <li className={`sdc-edit-group${expanded ? '' : ' sdc-edit-group--collapsed'}`} data-group={group.key}>
      <div className="sdc-edit-group__header" onDragOver={() => { if (drag?.draggedId != null && !expanded) onToggleExpanded(); }}>
        <button
          type="button"
          className="sdc-edit-group__disclosure"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={onToggleExpanded}
        >
          <Icon name="chevron-down" size="sm" className="sdc-edit-group__chevron" />
          {renaming ? null : (
            <Text as="h2" variant="section-title" className="sdc-edit-group__name">
              {group.label}
            </Text>
          )}
        </button>

        {renaming ? (
          <input
            ref={renameRef}
            className="sdc-edit-group__rename"
            value={nameDraft}
            aria-label={`Rename channel ${group.channelKey}`}
            onChange={(event) => setNameDraft(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitRename();
              if (event.key === 'Escape') {
                setRenaming(false);
                setNameDraft(group.channelKey);
              }
            }}
          />
        ) : null}

        <span className="sdc-edit-group__count">
          {group.items.length} {group.items.length === 1 ? 'message' : 'messages'}
        </span>
        {isPlaceholderId ? (
          <Badge tone="warning" title="New channels need a Slack channel ID before the demo can post here">
            NOT LINKED
          </Badge>
        ) : null}
        {!group.declared ? (
          <Badge tone="neutral" title="Created during the demo by an “Open code channel” step">
            CODE CHANNEL
          </Badge>
        ) : null}

        <span className="sdc-edit-group__spacer" />
        {reordering ? (
          isEmpty ? null : (
            <span className="sdc-edit-group__move" role="group" aria-label={`Move ${group.label} block`}>
              <IconButton
                icon="chevron-up"
                iconSize="sm"
                label={`Move ${group.label} block up`}
                disabled={!canMoveGroup(-1)}
                data-group-move="up"
                onClick={() => onMoveGroup(-1)}
              />
              <IconButton
                icon="chevron-down"
                iconSize="sm"
                label={`Move ${group.label} block down`}
                disabled={!canMoveGroup(1)}
                data-group-move="down"
                onClick={() => onMoveGroup(1)}
              />
            </span>
          )
        ) : (
          <OverflowMenu label={`Channel actions for ${group.label}`} items={menuItems} />
        )}
      </div>

      {expanded ? (
        <ul className="sdc-edit-group__rows" id={bodyId}>
          {isEmpty ? (
            <li className="sdc-edit-group__empty">
              <Text variant="supporting">{reordering ? 'No messages — move one here with the arrows.' : 'No messages yet.'}</Text>
            </li>
          ) : null}
          {group.items.map((item, position) => {
            const rid = item.step.id ?? '';
            // Draw the chain connector only when the step it fires after is the card right above.
            const pred = chainPredecessorIndex(messages, item.index);
            const above = position > 0 ? group.items[position - 1]! : null;
            const chainedToAbove = !!item.step.sendAutomatically && !!above && pred === above.index;
            return (
              <EditMessageRow
                key={String(rid)}
                layout={item}
                expanded={expandedMessageId === rid}
                selected={selectedId === rid}
                errors={errorsByMessage?.[String(rid)]}
                messages={messages}
                metadata={metadata}
                personas={personas}
                personaTypes={personaTypes}
                mentionNames={mentionNames}
                channelKeys={channelKeys}
                chainedToAbove={chainedToAbove}
                onToggle={() => onToggleMessage(rid)}
                onClose={() => onCloseMessage(rid)}
                onDuplicate={() => onDuplicateMessage(rid)}
                onAddAfter={() => onAddMessageAfter(rid)}
                onDelete={() => onDeleteMessage(rid)}
                reorder={
                  reordering
                    ? {
                        canUp: canMove(rid, -1),
                        canDown: canMove(rid, 1),
                        onUp: () => onMoveStep(rid, -1),
                        onDown: () => onMoveStep(rid, 1),
                      }
                    : undefined
                }
              />
            );
          })}
          {reordering ? null : (
            <li className="sdc-edit-group__addrow">
              <Button variant="ghost" size="sm" leadingIcon="plus" onClick={() => onAddMessage(group)}>
                Add message
              </Button>
            </li>
          )}
        </ul>
      ) : null}
    </li>
  );
}
