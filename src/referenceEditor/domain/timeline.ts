import type { Scenario, ScenarioMessage } from '@shared/types';
import { hasMoreSteps, nextIndex } from '@shared/rules';
import { buildCodeChannelNames } from './format';

/**
 * Turning the flat `messages[]` into what the timeline draws: which row is NEXT,
 * where the channel dividers go, and which rows belong to the same chained run.
 *
 * The NEXT rule lives in `shared/rules.ts` — one source for server and client.
 */

export type StepRunState = 'sent' | 'skip' | 'next' | 'idle';

export { nextIndex, hasMoreSteps };

/** `displayed` wins — even a manually activated skip row reads as sent. */
export function stepRunState(
  step: ScenarioMessage,
  index: number,
  nextIdx: number,
): StepRunState {
  if (step.displayed) return 'sent';
  if (step.skip) return 'skip';
  return index === nextIdx ? 'next' : 'idle';
}

export interface RowChannel {
  key: string;
  label: string;
}

/**
 * The channel a row belongs to, for grouping and the divider label. Mirrors the
 * server's resolution order: explicit `channel` key, then `channelLookup`, then
 * `targetCodeChannel` (shown by its create-card name), else the generic bucket.
 */
export function rowChannel(
  step: ScenarioMessage,
  codeChannelNames: Record<string, string>,
): RowChannel {
  if (step.channel) return { key: step.channel, label: `#${step.channel}` };
  if (step.channelLookup?.name) {
    return { key: step.channelLookup.name, label: `#${step.channelLookup.name}` };
  }
  if (step.targetCodeChannel) {
    return {
      key: step.targetCodeChannel,
      label: `#${codeChannelNames[step.targetCodeChannel] || step.targetCodeChannel}`,
    };
  }
  return { key: 'timeline', label: 'Timeline' };
}

/** Human label for the step that TRIGGERS a chained run, named once in its header. */
export function triggerLabel(previous: ScenarioMessage | null): string {
  if (!previous) return 'the start';
  if (previous.type === 'invite') return 'the invite';
  if (previous.type?.startsWith('code_channel_')) {
    return `${previous.user || 'the agent'}’s previous step`;
  }
  return `${previous.user || 'the previous'}’s message`;
}

export const isCodeChannelStep = (step: ScenarioMessage | null | undefined): boolean =>
  !!step?.type?.startsWith('code_channel_');

/** Everything the row renderer needs that depends on its neighbours. */
export interface TimelineRowLayout {
  displayNumber?: number;
  step: ScenarioMessage;
  index: number;
  state: StepRunState;
  /** A code-channel action tucked under the previous one (no avatar, tabbed). */
  isContinuation: boolean;
  /** First row of a contiguous `sendAutomatically` run — opens the bracket. */
  chainStart: boolean;
  /** Last row of that run — closes it. */
  chainEnd: boolean;
  /** Label of the step that kicks the run off, only set on `chainStart`. */
  chainTrigger: string;
  /** A full channel heading above this row, when the standing channel changed. */
  channelTitle: string | null;
  /** A light inset instead, when the change happens mid-cascade. */
  channelSwitch: string | null;
}

/**
 * Walk the scenario once and precompute every row's layout.
 *
 * The channel-divider rule is the subtle part. A change *inside* a chained run
 * draws a light inset rather than a heading, so the cascade still reads as one
 * block — and it deliberately does not consume the standing channel, so once the
 * run ends the real heading still lands above the next row and the presenter gets
 * their context back.
 */
export function buildTimelineLayout(steps: ScenarioMessage[]): TimelineRowLayout[] {
  const codeChannelNames = buildCodeChannelNames(steps);
  const nextIdx = nextIndex(steps);

  let lastChannel: string | null = null;
  let lastSwitch: string | null = null;

  return steps.map((step, index) => {
    const previous = index > 0 ? steps[index - 1]! : null;
    const following = index < steps.length - 1 ? steps[index + 1]! : null;

    // A thinking-block stream is a big first-class card: it always gets its own
    // header and never tucks under a prior step, and the row after it starts a
    // fresh group rather than tabbing under the stream.
    const isContinuation =
      isCodeChannelStep(step) &&
      step.type !== 'code_channel_stream' &&
      isCodeChannelStep(previous) &&
      previous!.type !== 'code_channel_stream' &&
      previous!.user === step.user;

    const chainStart = !!step.sendAutomatically && !previous?.sendAutomatically;
    const chainEnd = !!step.sendAutomatically && !following?.sendAutomatically;
    const midChain = !!step.sendAutomatically && !!previous?.sendAutomatically;

    const channel = rowChannel(step, codeChannelNames);
    let channelTitle: string | null = null;
    let channelSwitch: string | null = null;

    if (!isContinuation && midChain && channel.key !== lastChannel && channel.key !== lastSwitch) {
      lastSwitch = channel.key;
      channelSwitch = channel.label;
    } else if (!isContinuation && !midChain && channel.key !== lastChannel) {
      lastChannel = channel.key;
      lastSwitch = null;
      channelTitle = channel.label;
    }

    return {
      step,
      index,
      state: stepRunState(step, index, nextIdx),
      isContinuation,
      chainStart,
      chainEnd,
      chainTrigger: chainStart ? triggerLabel(previous) : '',
      channelTitle,
      channelSwitch,
    };
  });
}

/** The scenario declares interactivity, so holds and live buttons are possible. */
export const hasInteractivity = (scenario: Scenario | null): boolean =>
  !!scenario?.metadata?.interactivity;

/** The action_id of a message's clickable button, mirroring the server's lookup. */
function holdActionId(step: ScenarioMessage): string | null {
  if (step.type === 'button') return step.button?.actionId || (step.onClick ? 'button' : null);
  if (Array.isArray(step.blocks)) {
    for (const block of step.blocks) {
      if (block?.type === 'actions' && Array.isArray(block.elements)) {
        const element = block.elements.find((e: any) => e?.action_id);
        if (element) return element.action_id;
      }
    }
  }
  return null;
}

export const isInteractiveStep = (step: ScenarioMessage): boolean =>
  !!(step.onClick && step.onClick !== 'none' && holdActionId(step));

/**
 * Whether a step PAUSES the flow for a human, and what for. Mirrors the server's
 * arm conditions: a question holds whenever live; a button holds only when its
 * next step is chained (otherwise the presenter drives the follow-on anyway).
 */
export function holdKindFor(
  step: ScenarioMessage,
  index: number,
  steps: ScenarioMessage[],
  interactivity: boolean,
): 'answer' | 'click' | null {
  if (!interactivity) return null;
  if (step.type === 'question') return 'answer';
  if (isInteractiveStep(step) && steps[index + 1]?.sendAutomatically) return 'click';
  return null;
}
