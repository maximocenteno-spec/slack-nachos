import type { ScenarioMessage } from '@shared/types';
import type { BeatState } from './run';

export type ExpectedHold = 'answer' | 'click';

export interface TimelineRow {
  kind: 'row';
  beat: number;
  /** 1-based position in the scenario. */
  displayNumber: number;
  message: ScenarioMessage;
  state: BeatState;
  chained: boolean;
  /** The last step the flow sends before this chained one; null at the start. */
  trigger: ScenarioMessage | null;
  expectedHold: ExpectedHold | null;
  replyToBeat: number | null;
  /** 1-based number of the thread parent. Null when the parent is not in this scenario. */
  replyDisplayNumber: number | null;
  /** Seeded by Setup History: shown for context, outside the demo flow. */
  history: boolean;
}

/** The channel changes inside a chained run, so it is marked inline, not as a new group. */
export interface ChannelSwitch {
  kind: 'switch';
  beat: number;
  label: string;
}

export interface ChainRun {
  kind: 'chain';
  beat: number;
  entries: (TimelineRow | ChannelSwitch)[];
}

export type TimelineEntry = TimelineRow | ChannelSwitch | ChainRun;

export interface TimelineGroup {
  label: string;
  beat: number;
  count: number;
  entries: TimelineEntry[];
}

const isCodeChannelStep = (message: ScenarioMessage | undefined): boolean =>
  !!message?.type?.startsWith('code_channel_');

const codeChannelNames = (messages: ScenarioMessage[]): Record<string, string> => {
  const names: Record<string, string> = {};
  for (const message of messages) {
    const session = message.codeChannel?.sessionId;
    if (message.type === 'code_channel_create' && session) {
      names[session] = message.codeChannel?.name || session;
    }
  }
  return names;
};

/** The clickable button's action id, as `messageActionId` resolves it on the server. */
const actionId = (message: ScenarioMessage): string | null => {
  if (message.type === 'button') return message.button?.actionId ?? `noop_${message.id}`;
  for (const block of message.blocks ?? []) {
    if (block?.type !== 'actions' || !Array.isArray(block.elements)) continue;
    const element = (block.elements as { action_id?: string }[]).find((e) => e?.action_id);
    if (element?.action_id) return element.action_id;
  }
  return null;
};

/**
 * The server holds on a question, and on a live button whose next step is chained, but only
 * while Socket Mode is live. The scenario's `interactivity` metadata stands in for that here.
 */
const expectedHoldOf = (
  message: ScenarioMessage,
  next: ScenarioMessage | undefined,
  interactivity: boolean,
): ExpectedHold | null => {
  if (!interactivity) return null;
  if (message.type === 'question') return 'answer';
  const live = !!message.onClick && message.onClick !== 'none' && actionId(message) !== null;
  return live && next?.sendAutomatically ? 'click' : null;
};

const channelOf = (message: ScenarioMessage, names: Record<string, string>) => {
  if (message.targetCodeChannel) {
    const key = message.targetCodeChannel;
    return { key, label: `#${names[key] ?? key}` };
  }
  if (message.channelLookup?.name) {
    return { key: message.channelLookup.name, label: `#${message.channelLookup.name}` };
  }
  if (message.channel) return { key: message.channel, label: `#${message.channel}` };
  return { key: '', label: '' };
};

/**
 * Groups the beats by channel and brackets contiguous chained (`sendAutomatically`) beats.
 * A channel change inside a chained run is an inline switch, so the cascade stays one block.
 */
export const buildTimeline = (
  heads: ScenarioMessage[],
  states: BeatState[],
  interactivity: boolean,
  history = false,
): TimelineGroup[] => {
  const names = codeChannelNames(heads);
  const beatById = new Map(heads.map((message, beat) => [message.id, beat]));
  const groups: TimelineGroup[] = [];
  let chain: ChainRun | null = null;
  let lastChannel: string | null = null;
  let lastSwitch: string | null = null;
  let lastSent: ScenarioMessage | null = null;

  heads.forEach((message, beat) => {
    const previous = beat > 0 ? heads[beat - 1] : undefined;
    // A later code-channel step stays in the group opened by the previous step from this persona.
    const continuation =
      isCodeChannelStep(message) &&
      message.type !== 'code_channel_stream' &&
      isCodeChannelStep(previous) &&
      previous?.type !== 'code_channel_stream' &&
      previous?.user === message.user;
    const chained = !!message.sendAutomatically;
    const midChain = chained && !!previous?.sendAutomatically;
    const channel = channelOf(message, names);

    let switchLabel: string | null = null;
    if (!continuation && midChain && channel.key !== lastChannel && channel.key !== lastSwitch) {
      lastSwitch = channel.key;
      switchLabel = channel.label;
    } else if ((!continuation && !midChain && channel.key !== lastChannel) || !groups.length) {
      lastChannel = channel.key;
      lastSwitch = null;
      groups.push({ label: channel.label, beat, count: 0, entries: [] });
    }

    const group = groups[groups.length - 1]!;
    if (!chained) chain = null;
    else if (!midChain || !chain) {
      chain = { kind: 'chain', beat, entries: [] };
      group.entries.push(chain);
    }

    const target = chain ? chain.entries : group.entries;
    if (switchLabel) target.push({ kind: 'switch', beat, label: switchLabel });
    const replyToBeat = message.replyTo != null ? (beatById.get(message.replyTo) ?? null) : null;
    target.push({
      kind: 'row',
      beat,
      displayNumber: beat + 1,
      message,
      state: states[beat]!,
      chained,
      trigger: chained ? lastSent : null,
      expectedHold: expectedHoldOf(message, heads[beat + 1], interactivity),
      replyToBeat,
      replyDisplayNumber: replyToBeat == null ? null : replyToBeat + 1,
      history,
    });
    group.count += 1;
    if (!message.skip) lastSent = message;
  });

  return groups;
};

/** Flat beat rows in scenario order (channel groups and chain wrappers stripped). */
export const flattenTimelineRows = (groups: TimelineGroup[]): TimelineRow[] => {
  const rows: TimelineRow[] = [];
  for (const group of groups) {
    for (const entry of group.entries) {
      if (entry.kind === 'row') rows.push(entry);
      else if (entry.kind === 'chain') {
        for (const item of entry.entries) {
          if (item.kind === 'row') rows.push(item);
        }
      }
    }
  }
  return rows;
};

/** How many rows after CURRENT stay expanded before the "more" fold. */
export const UPCOMING_VISIBLE = 5;

export interface PresenterBuckets {
  done: TimelineRow[];
  completedCount: number;
  skippedCount: number;
  current: TimelineRow | null;
  /** Beat index of the first upcoming row (gets the NEXT label). */
  nextBeat: number | null;
  upcoming: TimelineRow[];
  more: TimelineRow[];
  finished: boolean;
}

/** Re-buckets a flat timeline for the distraction-free Presenter Mode layout. */
export const buildPresenterBuckets = (rows: TimelineRow[]): PresenterBuckets => {
  const currentIndex = rows.findIndex((row) => row.state === 'next');
  const finished = currentIndex < 0;
  const done = finished ? rows : rows.slice(0, currentIndex);
  const current = finished ? null : (rows[currentIndex] ?? null);
  const after = finished ? [] : rows.slice(currentIndex + 1);

  return {
    done,
    completedCount: done.filter((row) => row.state === 'sent').length,
    skippedCount: done.filter((row) => row.state === 'skipped' || row.state === 'bypassed').length,
    current,
    nextBeat: after[0]?.beat ?? null,
    upcoming: after.slice(0, UPCOMING_VISIBLE),
    more: after.slice(UPCOMING_VISIBLE),
    finished,
  };
};

/** Channel label for a timeline row (`#channel` or empty). */
export const messageChannelLabel = (
  message: ScenarioMessage,
  messages: ScenarioMessage[],
): string => channelOf(message, codeChannelNames(messages)).label;

/** Keep the authored channel/chain structure when Presenter splits completed and remaining rows. */
export const sliceTimelineGroups = (groups: TimelineGroup[], rows: TimelineRow[]): TimelineGroup[] => {
  const beats = new Set(rows.map(row => row.beat));
  return groups.flatMap(group => {
    const entries: TimelineEntry[] = [];
    let count = 0;
    for (const entry of group.entries) {
      if (entry.kind === 'chain') {
        const kept = entry.entries.filter(item => beats.has(item.beat));
        const rowCount = kept.filter(item => item.kind === 'row').length;
        if (rowCount) { entries.push({ ...entry, entries: kept }); count += rowCount; }
      } else if (entry.kind === 'row' && beats.has(entry.beat)) {
        entries.push(entry); count++;
      }
    }
    return count ? [{ ...group, count, entries }] : [];
  });
};
