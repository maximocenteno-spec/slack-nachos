import type { ScenarioMessage } from '@shared/types';
import { nextIndex } from '@shared/rules';

export type BeatState = 'sent' | 'next' | 'skipped' | 'bypassed' | 'pending';

/** One manual Send next within a beat. Chained messages belong to the part that starts them. */
export interface StageProgress {
  current: number;
  total: number;
}

export interface RunProgress {
  total: number;
  sent: number;
  current: number;
  /** Head of the beat the runner is on. A hold keeps this on the waiting beat. */
  next: ScenarioMessage | null;
  /** The next unsent, non-skip message. */
  nextAction: ScenarioMessage | null;
  beats: BeatState[];
  heads: ScenarioMessage[];
  /**
   * Manual parts for each beat. Null when the beat has a single part, or when every
   * executable message in it is already displayed.
   */
  stages: (StageProgress | null)[];
}

export interface Beat {
  start: number;
  messages: ScenarioMessage[];
}

/**
 * A beat is one authored message. The `onboarding_advance` steps the server expands from an
 * `onboarding_table` belong to the table's beat.
 */
export const groupBeats = (messages: ScenarioMessage[]): Beat[] => {
  const beats: Beat[] = [];
  messages.forEach((message, index) => {
    const last = beats[beats.length - 1];
    if (last && message.type === 'onboarding_advance') last.messages.push(message);
    else beats.push({ start: index, messages: [message] });
  });
  return beats;
};

/** Visible message heads and numbering shared by Run and Edit. */
export const authoredMessages = (messages: ScenarioMessage[]) => groupBeats(messages).map(beat => beat.messages[0]!);
export const displayMessageNumber = (messages: ScenarioMessage[], rawIndex: number): number => {
  const beats = groupBeats(messages);
  const at = beats.findIndex((beat, index) => rawIndex >= beat.start && rawIndex < (beats[index + 1]?.start ?? messages.length));
  return at + 1;
};

/** Manual parts inside one beat. `skip` rows are omitted — Send next never runs them. */
export const executionParts = (messages: ScenarioMessage[]): ScenarioMessage[][] => {
  const parts: ScenarioMessage[][] = [];

  for (const message of messages) {
    if (message.skip || message.disabled) continue;
    if (parts.length === 0 || message.sendAutomatically !== true) parts.push([message]);
    else parts[parts.length - 1]!.push(message);
  }

  return parts;
};

/**
 * The next manual part inside one beat. The first executable message opens part 1. Each later
 * message with `sendAutomatically` continues that part; a message without it opens the next.
 * Returns null for a single part and for a beat whose executable messages are all displayed.
 */
export const stageProgress = (messages: ScenarioMessage[]): StageProgress | null => {
  const parts = executionParts(messages);
  if (parts.length < 2) return null;

  const current = parts.findIndex((part) =>
    part.some((message) => !message.displayed && !message.bypassed),
  );
  if (current < 0) return null;

  return { current: current + 1, total: parts.length };
};

/** Share of the beat already finished. Part 2 of 3 means one part is done, so this is 1/3. */
export const completedPartRatio = (stage: StageProgress): number =>
  (stage.current - 1) / stage.total;

const beatState = (beat: Beat, isCurrent: boolean): BeatState => {
  const [head] = beat.messages;
  if (isCurrent) return 'next';
  if ((head?.skip || head?.disabled) && !head.displayed) return 'skipped';
  if (beat.messages.every((message) => message.displayed || message.skip || message.disabled)) return 'sent';
  if (beat.messages.every((message) => message.displayed || message.skip || message.disabled || message.bypassed)) {
    return head?.displayed ? 'sent' : 'bypassed';
  }
  return 'pending';
};

export const beatText = (message: ScenarioMessage): string => message.text || message.type || '';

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

/**
 * Flat message index for a jumped beat. Uses the next unsent step in that beat, so an
 * in-progress onboarding table previews its next update. A finished beat previews its head.
 */
export const beatPreviewIndex = (messages: ScenarioMessage[], beat: number): number => {
  const group = groupBeats(messages)[beat];
  if (!group) return -1;
  const pending = group.messages.findIndex(
    (message) => !message.displayed && !message.skip && !message.disabled && !message.bypassed,
  );
  return group.start + (pending >= 0 ? pending : 0);
};

export const beatRoute = (
  message: ScenarioMessage,
  messages: ScenarioMessage[],
): { sender: string; channel: string } => {
  const sender = message.user || message.username || '';
  if (message.targetCodeChannel) {
    const key = message.targetCodeChannel;
    return { sender, channel: `#${codeChannelNames(messages)[key] ?? key}` };
  }
  if (message.channelLookup?.name) return { sender, channel: `#${message.channelLookup.name}` };
  if (message.channel) return { sender, channel: `#${message.channel}` };
  return { sender, channel: '' };
};

/** True when this beat is an onboarding table (its advances share the same beat). */
export const isOnboardingBeat = (head: ScenarioMessage | null | undefined): boolean =>
  head?.type === 'onboarding_table' && !!head.onboardingTable;

/**
 * Skip is offered from the second onboarding part onward (Part 2 of N), once the
 * table itself has already been posted.
 */
export const canOfferOnboardingSkip = (progress: RunProgress): boolean => {
  if (!isOnboardingBeat(progress.next)) return false;
  const stage = progress.stages[progress.current];
  return (stage?.current ?? 0) >= 2;
};

/**
 * First startable step id in the beat after `beatIndex`. Typed-live (`skip`) rows
 * cannot be started from, so they are ignored.
 */
export const nextBeatStepId = (messages: ScenarioMessage[], beatIndex: number): number | null => {
  const next = groupBeats(messages)[beatIndex + 1];
  if (!next) return null;
  const step = next.messages.find((message) => message.id != null && !message.skip);
  return step?.id ?? null;
};

export const runProgress = (
  messages: ScenarioMessage[],
  heldStepId?: number | null,
): RunProgress => {
  const next = nextIndex(messages);
  const beats = groupBeats(messages);
  const heldAt =
    heldStepId == null ? -1 : messages.findIndex((message) => message.id === heldStepId);
  const anchor = heldAt >= 0 ? heldAt : next;
  const current = beats.findIndex(
    (beat) => anchor >= beat.start && anchor < beat.start + beat.messages.length,
  );
  const states = beats.map((beat, index) => beatState(beat, index === current));

  return {
    total: beats.length,
    sent: states.filter((state) => state === 'sent').length,
    current,
    next: beats[current]?.messages[0] ?? null,
    nextAction: next === -1 ? null : messages[next]!,
    beats: states,
    heads: beats.map((beat) => beat.messages[0]!),
    stages: beats.map((beat) => stageProgress(beat.messages)),
  };
};
