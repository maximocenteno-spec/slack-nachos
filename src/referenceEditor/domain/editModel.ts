import { groupBeats, displayMessageNumber } from '../../utils/run';
import type { Scenario, ScenarioMessage } from '@shared/types';
import { buildCodeChannelNames } from './format';
import { buildTimelineLayout, rowChannel, type TimelineRowLayout } from './timeline';
import { draftChannelKeys } from '../stores/editDraftStore';

/**
 * Edit-Mode-only shape and helpers.
 *
 * `shared/types.ts` is the wire contract for the server and the Run screen, so
 * the one extra field the prototype needs lives in this LOCAL extension.
 *
 * Execution model (checked against `server/controllers/runController.ts` and
 * `shared/rules.ts`, NOT invented here):
 *  - **Send order is the flat `messages[]` order**, across every channel. The
 *    channel groups in the editor are only a view over that array.
 *  - **Chained** = `sendAutomatically: true`. When Send next posts a step, the
 *    server reports `autoTrigger` if the NEXT runnable step (not sent, not
 *    `skip`) is chained, and the client cascades into it. So a chained message
 *    always fires after the previous runnable message in send order — which may
 *    live in a different channel. There is no explicit predecessor and no
 *    stop/continue-on-error policy in the runner.
 *  - **Typed live** = `skip: true`. Send next / Send automatically step over it;
 *    it can only be posted from Run (send-message) or typed in Slack by a person.
 *  - **History** = `isHistory: true`. Posted by Setup history before the demo.
 *  - **Disabled** has NO runner support today. `disabled` below is a
 *    prototype-only flag the server would ignore (it would still send the step).
 */
export interface EditableMessage extends ScenarioMessage {
  /** PROTOTYPE ONLY — the runner has no "disabled" concept yet (see gaps doc). */
  disabled?: boolean;
  /** Author note found in real configs; never sent to Slack. */
  _note?: string;
}

/** How a message enters the run. The four flags are mutually exclusive in every real config. */
export type SendMode = 'manual' | 'chained' | 'live' | 'history';

export const SEND_MODE_OPTIONS: Array<{ value: SendMode; label: string }> = [
  { value: 'manual', label: 'Presenter sends it (Send next)' },
  { value: 'chained', label: 'Chain to previous message' },
  { value: 'live', label: 'Typed live in Slack' },
  { value: 'history', label: 'Seeded as history' },
];

export function sendModeOf(message: ScenarioMessage): SendMode {
  if (message.isHistory) return 'history';
  if (message.skip) return 'live';
  if (message.sendAutomatically) return 'chained';
  return 'manual';
}

/** The flag patch for a send mode — clears the other three so they never combine. */
export function sendModePatch(mode: SendMode): Partial<ScenarioMessage> {
  return {
    isHistory: mode === 'history' ? true : undefined,
    skip: mode === 'live' ? true : undefined,
    sendAutomatically: mode === 'chained' ? true : undefined,
  };
}

/** A message is chained when it auto-fires after the previous runnable step. */
export const isChained = (message: ScenarioMessage): boolean => !!message.sendAutomatically;

export const isDisabled = (message: ScenarioMessage): boolean =>
  !!(message as EditableMessage).disabled;

/**
 * Index of the step a chained message will auto-fire after, mirroring the run
 * engine: walk back over steps the live flow never sends via Send next — typed
 * live (`skip`) and history (`isHistory`, already sent by Setup). Disabled steps
 * are skipped too, as the prototype assumes they would be. `-1` ⇒ none.
 */
export function chainPredecessorIndex(messages: ScenarioMessage[], index: number): number {
  for (let i = index - 1; i >= 0; i--) {
    const m = messages[i]!;
    if (m.skip || m.isHistory || isDisabled(m) || m.type === 'onboarding_advance') continue;
    return i;
  }
  return -1;
}

/** Messages that depend on `id`: thread replies, and the chained step that fires after it. */
export function dependentsOf(
  messages: ScenarioMessage[],
  id: number | string,
): { replies: number[]; chainedFollower: number | null } {
  const index = messages.findIndex((m) => (m.id ?? '') === id);
  const replies: number[] = [];
  messages.forEach((m, i) => {
    if (m.replyTo != null && m.replyTo === id) replies.push(displayMessageNumber(messages, i));
  });
  let chainedFollower: number | null = null;
  if (index >= 0) {
    for (let i = index + 1; i < messages.length; i++) {
      const m = messages[i]!;
      if (m.skip || m.isHistory || isDisabled(m) || m.type === 'onboarding_advance') continue;
      if (m.sendAutomatically) chainedFollower = displayMessageNumber(messages, i);
      break;
    }
  }
  return { replies, chainedFollower };
}

export interface EditGroup {
  /** Unique, stable-ish id of this block: `<channel>:<first message id>` (or `<channel>:empty`). */
  key: string;
  /** The channel this block posts to (the channel key IS its name). */
  channelKey: string;
  /** The "#name" heading shown for the group. */
  label: string;
  items: TimelineRowLayout[];
  /** Declared in `metadata.channels` (code channels are created during the demo). */
  declared: boolean;
  /** The Slack channel id from `metadata.channels` (placeholder for new ones). */
  channelId?: string;
}

/**
 * Channel groups for the editor = CONSECUTIVE RUNS of the global send order.
 * The timeline is one sequence; a channel that appears again later gets its
 * own block (blocks are never merged by channel), exactly like the Run view.
 * Declared channels with no messages are listed at the end as empty blocks so
 * they can receive a first message.
 */
export function buildEditGroups(draft: Scenario | null): EditGroup[] {
  if (!draft) return [];
  const codeNames = buildCodeChannelNames(draft.messages);
  const beats = groupBeats(draft.messages);
  const layout = buildTimelineLayout(beats.map(beat => beat.messages[0]!)).map((item, index) => ({ ...item, displayNumber: index + 1, index: beats[index]!.start }));
  const declared = draft.metadata?.channels ?? {};

  const groups: EditGroup[] = [];
  for (const item of layout) {
    const key = rowChannel(item.step, codeNames).key;
    const last = groups[groups.length - 1];
    if (last && last.channelKey === key) {
      last.items.push(item);
      continue;
    }
    groups.push({
      key: `${key}:${String(item.step.id ?? item.index)}`,
      channelKey: key,
      label: `#${codeNames[key] ?? key}`,
      items: [item],
      declared: key in declared,
      channelId: declared[key],
    });
  }
  const used = new Set(groups.map((g) => g.channelKey));
  for (const key of draftChannelKeys(draft)) {
    if (used.has(key)) continue;
    groups.push({ key: `${key}:empty`, channelKey: key, label: `#${key}`, items: [], declared: key in declared, channelId: declared[key] });
  }
  return groups;
}

/** Personas available as message senders: token/name maps first, else the ones in use. */
export function draftPersonas(draft: Scenario | null): string[] {
  if (!draft) return [];
  const declared = Object.keys(draft.metadata?.tokenEnv ?? draft.metadata?.tokens ?? {});
  const used = new Set(declared);
  for (const m of [...draft.messages, ...(draft.history ?? [])]) if (m.user) used.add(m.user);
  return [...used];
}

/** Normalize a row's stored `type` to a select value ('' / undefined ⇒ message). */
export const typeValue = (message: ScenarioMessage): string =>
  message.type && message.type !== 'simple' ? message.type : 'message';
