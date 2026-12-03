import { displayMessageNumber } from '../../../../utils/run';
import { messageUpdates } from '../../../../utils/messageUpdates';
import { MessageUpdatesBadge, MessageUpdatesList } from '../../../../components/Timeline/MessageCard/MessageUpdates';
import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ScenarioMessage, ScenarioMetadata } from '@shared/types';
import type { TimelineRowLayout } from '../../../domain/timeline';
import { chainPredecessorIndex, isDisabled, sendModeOf, typeValue } from '../../../domain/editModel';
import { Badge, Icon, IconButton, Text, type BadgeTone, type IconName } from '../../ui';
import { rowBadges, rowSummary, rowTitle } from '../../run/timeline/rowContent';
import Modal from '../../../../components/common/Modal/Modal';
import CommonButton from '../../../../components/common/buttons/Button/Button';
import { normalizeChannelName, channelNameError } from '../../../domain/channelName';
import { useEditDraftStore, draftChannelKeys } from '../../../stores/editDraftStore';
import { useMessageDrag } from './MessageDragContext';
import MessageEditActions from '../MessageEditActions';
import MessageEditPopover from '../MessageEditPopover';
import { messageIsDirty, preloadedKey } from '../../../domain/messageDraft';
import { MessageComposer } from './MessageComposer';
import { MrkdwnBlocks } from '../../timeline/parts/Mrkdwn';
import { senderDisplayName } from '../../../../utils/senderDisplay';
import { formatMentions } from '../../../domain/format';
import { OverflowMenu, type OverflowItem } from './OverflowMenu';
import type { FieldError } from '../../../services/editService';

/**
 * One message card: send-order # · avatar + name · state ·
 * one-line preview · delay · ⋯ · chevron.
 *
 * ONE editing pattern for every type — click the card to open its composer:
 *  - Sender + a Slack-style composer for the message text (mrkdwn source).
 *  - For structured types (blocks, onboarding tables, thinking blocks…) the
 *    composer edits only their text (caption / title / notification text);
 *    the structure itself is edited in the JSON (Download / Upload config).
 * Clicking the header again (or the chevron) collapses it; edits are kept.
 */

/** Plain text = everything about it is editable in the card. */
export const isPlainText = (m: ScenarioMessage): boolean =>
  typeValue(m) === 'message' && !m.blocks?.length && !m.image && !m.card;

/** What the composer edits (`text`) for each type; absent ⇒ no text to compose. */
const TEXT_LABEL: Record<string, string> = {
  message: 'Message',
  image: 'Caption',
  block: 'Notification text',
  question: 'Text above the question',
  button: 'Message',
  onboarding_table: 'Table title',
  code_channel_stream: 'Thinking block title',
  code_channel_create: 'Message',
  code_channel_canvas: 'Message',
  code_channel_diff: 'Message',
  code_channel_view: 'Message',
};
/** Action steps that post as no one. */
const NO_SENDER = new Set(['invite', 'await_mention']);

const KIND_LABEL: Record<string, string> = {
  message: 'Text message',
  block: 'Rich message (Block Kit)',
  question: 'Question card',
  button: 'Button',
  image: 'Image',
  onboarding_table: 'Onboarding table',
  code_channel_stream: 'Thinking block',
  await_mention: 'Wait for mention',
  invite: 'Invite',
  code_channel_create: 'Code channel',
  code_channel_canvas: 'Canvas',
  code_channel_diff: 'Diff',
  code_channel_view: 'Live preview',
  code_channel_properties: 'Session properties',
};
const kindLabel = (m: ScenarioMessage) => KIND_LABEL[typeValue(m)] ?? typeValue(m);
export interface EditMessageRowProps {
  preloaded?: boolean;
  layout: TimelineRowLayout;
  expanded: boolean;
  selected: boolean;
  errors?: FieldError[];
  messages: ScenarioMessage[];
  metadata: ScenarioMetadata;
  personas: string[];
  personaTypes: Record<string, string>;
  mentionNames: Record<string, string>;
  channelKeys: string[];
  /** The previous card in this channel is the step this one chains after. */
  chainedToAbove: boolean;
  onToggle: () => void;
  /** Close the editor if it's open (outside click). Never discards changes. */
  onClose: () => void;
  onDuplicate: () => void;
  onAddAfter: () => void;
  onDelete: () => void;
  /** Reorder Mode: show ↑/↓ instead of the editing controls; the card doesn't open. */
  reorder?: { canUp: boolean; canDown: boolean; onUp: () => void; onDown: () => void };
}

interface StateChip {
  label: string;
  tone: BadgeTone;
  icon?: IconName;
  title: string;
}

/**
 * Avatar colour + initials exactly as slack-control-panel-v2's `common/Avatar`
 * (`utils/messageText.getAvatarColor` palette, first+last initials).
 */
const V2_AVATAR_COLORS = [
  'var(--sdc-purple-700)',
  'var(--sdc-green-700)',
  'var(--sdc-blue-700)',
  'var(--sdc-red-600)',
  'var(--sdc-amber-700)',
  'var(--sdc-green-600)',
  'var(--sdc-violet-600)',
  'var(--sdc-red-700)',
];
function v2AvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return V2_AVATAR_COLORS[hash % V2_AVATAR_COLORS.length]!;
}
function v2Initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

/** Behaviour indicators — one per state, only when it differs from "normal". */
function stateChips(step: ScenarioMessage, _messages: ScenarioMessage[], _index: number): StateChip[] {
  const chips: StateChip[] = [];
  const mode = sendModeOf(step);
  // Chained → inline "⚡ Chained" label and History → clock on the avatar, as in
  // the v2 Run timeline (TimelineRow); only Typed live / Disabled stay badges.
  if (mode === 'live') {
    chips.push({ label: 'Typed live', tone: 'neutral', title: 'Send next skips it — typed live in Slack' });
  }
  if (isDisabled(step)) {
    chips.push({ label: 'Disabled', tone: 'neutral', title: 'Left out of the run (prototype only — needs backend support)' });
  }
  return chips;
}

export function EditMessageRow(props: EditMessageRowProps) {
  const draft = useEditDraftStore(s => s.draft);
  const savedRevision = useEditDraftStore(s => s.savedRevision);
  const {
    layout,
    preloaded = false,
    expanded,
    selected,
    errors,
    messages,
    metadata,
    personas,
    personaTypes,
    mentionNames,
    channelKeys,
    chainedToAbove,
    onToggle,
    onClose,
    onDuplicate,
    onAddAfter,
    onDelete,
    reorder,
  } = props;
  const { step, index } = layout;
  const drag = useMessageDrag();
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelError, setNewChannelError] = useState('');
  const channelFormId = useId();
  const seq = layout.displayNumber ?? index + 1;
  const updates = messageUpdates(messages, step);
  const id = preloaded ? preloadedKey(step.id ?? '') : step.id ?? '';
  const title = step.user ? senderDisplayName(step.user, mentionNames, personaTypes[step.user]) : rowTitle(step);
  const summary = rowSummary(step, mentionNames);
  const mode = preloaded ? 'history' : sendModeOf(step);
  // Only the persona role (APP / AGENT) — message-type chips are left off the card;
  // the type is shown in the editor's Type field.
  const typeBadges = rowBadges(step, 'idle', personaTypes)
    .filter((badge) => badge.label === 'APP' || badge.label === 'AGENT')
    // v2 shows the persona role as a NEUTRAL badge ("App" / "Agent").
    .map((badge) => ({ ...badge, tone: 'neutral' as BadgeTone, label: badge.label === 'APP' ? 'App' : 'Agent' }));
  const chainPred = mode === 'chained' ? chainPredecessorIndex(messages, index) : -1;
  const chips = stateChips(step, messages, index);
  const hasErrors = !!errors?.length;
  const delay = step.delay ?? 0;
  const plain = isPlainText(step);
  const open = expanded;
  const type = typeValue(step);
  const textLabel = TEXT_LABEL[type];
  const disabled = isDisabled(step);

  const classes = [
    'sdc-edit-row',
    reorder ? 'sdc-edit-row--reordering' : null,
    selected ? 'sdc-edit-row--selected' : null,
    open ? 'sdc-edit-row--expanded' : null,
    expanded && textLabel ? 'sdc-edit-row--manual' : null,
    hasErrors ? 'sdc-edit-row--invalid' : null,
    mode === 'live' ? 'sdc-edit-row--live' : null,
    mode === 'history' ? 'sdc-edit-row--history' : null,
    isDisabled(step) ? 'sdc-edit-row--disabled' : null,
    chainedToAbove ? 'sdc-edit-row--chained-above' : null,
  ]
    .filter(Boolean)
    .join(' ');

  const menuItems: OverflowItem[] = [
    { label: 'Add message after', icon: 'plus', onSelect: onAddAfter },
    { label: 'Delete message', icon: 'trash', tone: 'danger', onSelect: onDelete },
  ];

  // Clicking the card only SELECTS it (Preview). Editing is toggled by the pencil.
  const editing = open && !reorder;
  const rowRef = useRef<HTMLLIElement>(null);
  const allowCardDrag = useRef(true);

  const popoverAnchor = useRef<HTMLLIElement>(null);
  const onCompactClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('[data-no-toggle], button, select, input, textarea')) return;
    useEditDraftStore.getState().setSelectedMessage(id);
  };
  const patch = (p: Partial<ScenarioMessage>) => useEditDraftStore.getState().patchMessage(id, p);
  const destination = step.channel ?? step.channelLookup?.name ?? step.targetCodeChannel ?? "";
  const actorError = errors?.find((e) => e.field === 'actor')?.message;
  const contentError = errors?.find((e) => e.field === 'content')?.message;

  const card = (
    <li ref={rowRef} className={classes} data-id={String(id)} data-idx={index} aria-invalid={hasErrors || undefined}
      data-dragging={drag?.draggedId === id || undefined}
      data-drop-position={drag?.target?.id === id ? drag.target.position : undefined}
      draggable={!!drag?.enabled && !!reorder}
      onPointerDownCapture={event => {
        const target = event.target as HTMLElement;
        allowCardDrag.current = !!target.closest('[data-drag-handle]') || !target.closest('button, input, textarea, select, a, label, form, [contenteditable="true"]');
      }}
      onDragStart={event => {
        if (!reorder || !drag?.enabled || !allowCardDrag.current) { event.preventDefault(); return; }
        event.stopPropagation();
        drag?.start(event, id);
      }}
      onDragEnd={() => { allowCardDrag.current = true; drag?.end(); }}
      onDragOver={preloaded ? undefined : event => drag?.over(event, id)} onDrop={preloaded ? undefined : event => drag?.drop(event, id)}>
      {editing && <div className="merged-row-destination">
        <label htmlFor={`${channelFormId}-destination`}>Channel</label>
        <select id={`${channelFormId}-destination`} className="sdc-edit-select" aria-label={`Channel for message ${seq}`} value={destination}
          onChange={event => {
            if (event.target.value === '__create_channel__') {
              setNewChannelName(''); setNewChannelError(''); setCreateChannelOpen(true);
              return;
            }
            patch({ channel: event.target.value, channelLookup: undefined, targetCodeChannel: undefined });
          }}>
          <option value="">Choose channel…</option>
          {[...new Set([...channelKeys, destination])].filter(Boolean).map(key => <option key={key} value={key}>#{key}</option>)}
          <option value="__create_channel__">＋ Create new channel…</option>
        </select>
      </div>}
      {createChannelOpen && <Modal open title="Create new channel" description="Create a channel in this demo and use it for this message."
        onClose={() => { setCreateChannelOpen(false); document.getElementById(`${channelFormId}-destination`)?.focus(); }}
        footer={<><CommonButton variant="outlined" onClick={() => { setCreateChannelOpen(false); document.getElementById(`${channelFormId}-destination`)?.focus(); }}>Cancel</CommonButton>
          <CommonButton type="submit" form={`${channelFormId}-create`}>Create channel</CommonButton></>}>
        <form id={`${channelFormId}-create`} className="message-channel-create-form" onSubmit={event => {
          event.preventDefault();
          const store = useEditDraftStore.getState();
          const key = normalizeChannelName(newChannelName);
          const error = channelNameError(key, draftChannelKeys(store.draft));
          if (error) { setNewChannelError(error); return; }
          setCreateChannelOpen(false);
          store.createChannelForMessage(id, key);
          requestAnimationFrame(() => {
            const row = [...document.querySelectorAll<HTMLElement>('.reference-message-editor [data-id]')].find(el => el.dataset.id === String(id));
            row?.querySelector<HTMLSelectElement>('.merged-row-destination select')?.focus();
          });
        }}>
          <label htmlFor={`${channelFormId}-name`}>Channel name</label>
          <input id={`${channelFormId}-name`} data-autofocus autoComplete="off" placeholder="e.g. campaign-planning" value={newChannelName}
            aria-invalid={!!newChannelError} aria-describedby={newChannelError ? `${channelFormId}-error` : undefined}
            onChange={event => { setNewChannelName(event.target.value); setNewChannelError(''); }} />
          {newChannelError && <p id={`${channelFormId}-error`} role="alert">{newChannelError}</p>}
        </form>
      </Modal>}
      <div className="sdc-edit-row__compact" onClick={onCompactClick}>
        {reorder && <button type="button" className="sdc-message-drag-handle" data-drag-handle draggable={!!drag?.enabled && !!reorder}
          aria-label={`Reorder message ${seq}`} title="Drag to reorder, or focus and use ↑ / ↓"
          onClick={event => event.stopPropagation()}
          onKeyDown={event => drag?.key(event, id)}>
          <Icon name="grip" size="sm" />
        </button>}


        {hasErrors ? (
          <span className="sdc-edit-marker sdc-edit-marker--error" title={`${errors!.length} issue${errors!.length === 1 ? '' : 's'}`}>
            <Icon name="info" size="sm" />
            <span className="sdc-visually-hidden">Message {seq} has validation issues</span>
          </span>
        ) : (
          <span className="sdc-edit-marker" title={`Send order: #${seq} across all channels`}>
            {seq}
          </span>
        )}

        <div className="sdc-edit-row__toggle">
          <span className="sdc-edit-row__avatarslot" aria-hidden>
            <span className="sdc-edit-row__avatar" style={step.user ? { background: v2AvatarColor(title) } : undefined}>
              {v2Initials(title)}
            </span>
            {mode === 'history' ? (
              <span className="sdc-edit-row__history" title="Posted by Setup history before the demo">
                <Icon name="clock" size="sm" />
              </span>
            ) : null}
          </span>
          <div className="sdc-edit-row__content">
            <span className="sdc-edit-row__titleline">
              {editing && !NO_SENDER.has(type) ? (
                // Sender — edited in place of the display name.
                <select
                  className="sdc-edit-select sdc-edit-row__actor"
                  aria-label="Sender"
                  aria-invalid={actorError ? true : undefined}
                  value={step.user ?? ''}
                  onChange={(event) => patch({ user: event.target.value || undefined })}
                >
                  <option value="">Choose sender…</option>
                  {(['person', 'agent', 'app'] as const).map(kind => {
                    const group = personas.filter(p => {
                      const type = personaTypes[p] === 'agent' || /agent$/i.test(p) ? 'agent' : personaTypes[p] === 'app' ? 'app' : 'person';
                      return type === kind;
                    });
                    return group.length ? <optgroup key={kind} label={kind === 'person' ? 'People' : kind === 'agent' ? 'Agents' : 'Apps'}>
                      {group.map(p => <option key={p} value={p}>{senderDisplayName(p, mentionNames, personaTypes[p])}</option>)}
                    </optgroup> : null;
                  })}
                </select>
              ) : (
                <Text as="span" variant="body-strong" className="sdc-edit-row__title">
                  {title}
                </Text>
              )}
              {preloaded && <Badge tone="neutral">Preloaded</Badge>}
              {!editing && messageIsDirty(draft, savedRevision, id) && <Badge tone="warning">Unsaved changes</Badge>}
              {updates && <MessageUpdatesBadge updates={updates} />}
              {typeBadges.map((badge) => (
                <Badge key={badge.label} tone={badge.tone} icon={badge.icon}>
                  {badge.label}
                </Badge>
              ))}
              {chips.map((chip) => (
                <Badge key={chip.label} tone={chip.tone} icon={chip.icon} title={chip.title}>
                  {chip.label}
                </Badge>
              ))}
              {mode === 'chained' ? (
                <span
                  className="sdc-edit-row__chained"
                  title={chainPred >= 0 ? `Sends automatically right after #${displayMessageNumber(messages, chainPred)}` : 'Chained, but nothing comes before it'}
                >
                  <Icon name="paperclip" size="sm" />
                  Chained
                </span>
              ) : null}
            </span>
            {/* In Edit Mode the composer below replaces the one-line preview. */}
            {editing ? null : step.text?.trim() && textLabel ? (
              // Collapsed: the mrkdwn source rendered as Slack would (bold, italic,
              // links, bullets, code, emoji). Reopening shows the source again.
              <MrkdwnBlocks
                text={formatMentions(step.text, mentionNames)}
                className="sdc-edit-row__summary sdc-edit-row__formatted"
              />
            ) : (
              <span className="sdc-edit-row__summary">{summary || 'No content yet'}</span>
            )}
          </div>
        </div>

        {editing ? (
          <label className="message-delay-field" data-no-toggle>
            <span className="message-delay-label">Delay</span>
            <span className="sdc-delay-input sdc-edit-row__delay-input" title="Delay before posting">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={999}
              value={delay}
              aria-label={`Delay in seconds for message ${seq}`}
              onChange={(event) => {
                const n = Math.max(0, Math.min(999, Math.round(Number(event.target.value) || 0)));
                useEditDraftStore.getState().setDelay(id, n);
              }}
            />
            <span aria-hidden>s</span>
            </span>
          </label>
        ) : (
          <span className="sdc-edit-row__delay" title={`Waits ${delay}s before posting`}>
            {delay}s
          </span>
        )}

        {reorder ? (
          <span data-no-toggle className="sdc-edit-row__move" role="group" aria-label={`Move message ${seq}`}>
            <IconButton
              icon="chevron-up"
              iconSize="sm"
              label={`Move message ${seq} up`}
              disabled={!reorder.canUp}
              data-move="up"
              onClick={reorder.onUp}
            />
            <IconButton
              icon="chevron-down"
              iconSize="sm"
              label={`Move message ${seq} down`}
              disabled={!reorder.canDown}
              data-move="down"
              onClick={reorder.onDown}
            />
          </span>
        ) : (
          <>
            {/* Pencil toggles Edit Mode — same control, same spot in both states. */}
            <span data-no-toggle className="sdc-edit-row__editbtn">
              <IconButton
                icon="edit"
                iconSize="sm"
                label={editing ? `Close editor for message ${seq}` : `Edit message ${seq}`}
                title={editing ? 'Close message editor' : 'Edit message'}
                aria-pressed={editing}
                onClick={onToggle}
              />
            </span>

            {/* Context menu is the rightmost action. */}
            {!preloaded && <span data-no-toggle className="sdc-edit-row__menu">
              <OverflowMenu label={`Actions for message ${seq}`} items={menuItems} />
            </span>}
          </>
        )}
      </div>

      {open && !reorder ? (
        <div className="sdc-edit-row__body">
          {textLabel ? (
            <MessageComposer
              label={textLabel}
              value={step.text ?? ''}
              placeholder={plain ? 'Type the message…' : `${textLabel} (optional)`}
              invalid={plain && !!contentError}
              autoFocus
              onChange={(text) => patch({ text })}
            />
          ) : null}

          {!preloaded && <MessageSettings step={step} index={index} messages={messages} />}

          {actorError || (plain && contentError) ? (
            <p className="sdc-edit-error" role="alert">{actorError ?? contentError}</p>
          ) : null}
          {!plain ? (
            <p className="sdc-msg-edit__note">
              <Icon name="info" size="sm" />
              <span>
                {kindLabel(step)}
                {textLabel ? ` — only the ${textLabel.toLowerCase()} is edited here. ` : ' — '}
                Edit its structure in the JSON (Manage → Download config, then Upload config).
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
      {!editing && updates && <MessageUpdatesList updates={updates} />}
      {editing && <MessageEditActions id={id} onClose={onClose} />}
    </li>
  );
  if (!editing) return card;
  return <li ref={popoverAnchor} className="message-edit-source" data-message-id={String(id)}>
    <div><strong>{title}</strong><Badge tone="brand">Editing</Badge></div>
    <p>{summary || 'Message editor open'}</p>
    <MessageEditPopover anchor={popoverAnchor} messageId={id} onClose={onClose}>{card}</MessageEditPopover>
  </li>;
}

/**
 * Settings under the composer: "Chain to previous", "Typed live", "Disable message".
 * They're mutually exclusive in the runner (`sendAutomatically` vs `skip`):
 * checking one clears and disables the other. `isHistory` is NOT touched here —
 * Setup History is managed separately.
 */
function MessageSettings({
  step,
  index,
  messages,
}: {
  step: ScenarioMessage;
  index: number;
  messages: ScenarioMessage[];
}) {
  const setSendMode = useEditDraftStore.getState().setSendMode;
  const id = step.id ?? '';
  const chained = !!step.sendAutomatically;
  const live = !!step.skip;
  const pred = chainPredecessorIndex(messages, index);

  return (
    <div className="sdc-msg-settings">
      <label
        className="sdc-edit-check"
        title={
          live
            ? 'Typed live messages can’t be chained'
            : pred >= 0
              ? `Sends automatically right after #${displayMessageNumber(messages, pred)}`
              : 'Nothing comes before it to chain to'
        }
      >
        <input
          type="checkbox"
          checked={chained}
          disabled={live}
          onChange={(event) =>
            setSendMode(id, { sendAutomatically: event.target.checked || undefined, skip: undefined })
          }
        />
        Chain to previous
      </label>
      <label
        className="sdc-edit-check"
        title={
          chained
            ? 'Chained messages are sent automatically, so they can’t be typed live'
            : 'Send next skips it — a person types it live in Slack'
        }
      >
        <input
          type="checkbox"
          checked={live}
          disabled={chained}
          onChange={(event) =>
            setSendMode(id, { skip: event.target.checked || undefined, sendAutomatically: undefined })
          }
        />
        Typed live
      </label>
      <label className="sdc-edit-check" title="Keeps the message in the scenario but leaves it out of the run">
        <input
          type="checkbox"
          checked={isDisabled(step)}
          onChange={(event) =>
            useEditDraftStore
              .getState()
              .patchMessage(id, { disabled: event.target.checked || undefined } as Partial<ScenarioMessage>)
          }
        />
        Disable message
      </label>
    </div>
  );
}
