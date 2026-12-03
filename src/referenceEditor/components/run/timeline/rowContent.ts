import type { ScenarioMessage } from '@shared/types';
import type { StepRunState } from '../../../domain/timeline';
import { emojify, formatMentions } from '../../../domain/format';
import type { BadgeTone } from '../../ui';
import type { IconName } from '../../ui';

/**
 * Pure helpers that turn a step into the compact-row surface the Run timeline
 * draws: a strong title, a one-line summary, and the type/state badges. The
 * scenario JSON has no authored `title`, so the title is the persona (Slack's
 * bold sender line) and the summary is the one-lined message body — anywhere it
 * has to guess, it guesses the way the run-status subtitle already does.
 */

export interface RowBadge {
  label: string;
  tone: BadgeTone;
  icon?: IconName;
}

const COLLAPSE_WHITESPACE = /\s+/g;

/** Squash a body to one clean line, resolving mentions and emoji shortcodes. */
function oneLine(text: string, mentionNames: Record<string, string>): string {
  return emojify(formatMentions(text, mentionNames))
    .replace(COLLAPSE_WHITESPACE, ' ')
    .trim();
}

/** The bold sender/title line. Falls back to a step-type label when unnamed. */
export function rowTitle(step: ScenarioMessage): string {
  if (step.user) return step.user;
  if (step.type === 'invite') return 'Invite to channel';
  if (step.type === 'await_mention') return 'Awaiting a live message';
  if (step.type === 'createChannel') return `Create #${step.name ?? 'channel'}`;
  if (step.type?.startsWith('code_channel_')) return step.codeChannel?.name ?? 'Code agent';
  if (step.type === 'question') return 'Question';
  return 'Message';
}

/** The muted one-line summary under the title. */
export function rowSummary(
  step: ScenarioMessage,
  mentionNames: Record<string, string>,
): string {
  if (step.text) return oneLine(step.text, mentionNames);

  const who = step.user ?? 'The agent';
  switch (step.type) {
    case 'invite':
      return `${(step.userIds || []).length || 'Some'} people self-join the channel`;
    case 'await_mention':
      return `Holds for a live mention of ${who}`;
    case 'question':
      return `${who} posts an AskUserQuestion card`;
    case 'button':
      return step.button?.text ? `Button: ${step.button.text}` : `${who} posts a button`;
    case 'code_channel_stream':
      return `${who} streams a thinking block`;
    case 'code_channel_create':
      return `${who} opens a code channel`;
    case 'code_channel_canvas':
      return `${who} shares a canvas`;
    case 'code_channel_diff':
      return `${who} shares a code diff`;
    case 'code_channel_view':
      return `${who} shares a live preview`;
    case 'code_channel_properties':
      return `${who} updates the session`;
    case 'onboarding_table':
      return `${who} posts an onboarding table`;
    default:
      return step.image ? `${who} uploads an image` : `${who} — ${step.type ?? 'message'}`;
  }
}

const CODE_CHANNEL_BADGE: Record<string, string> = {
  code_channel_create: 'CODE CHANNEL',
  code_channel_canvas: 'CANVAS',
  code_channel_diff: 'DIFF',
  code_channel_view: 'PREVIEW',
  code_channel_properties: 'SESSION',
};

/**
 * The row's type/state badges (R2). `CURRENT` marks the next beat; the persona
 * role echoes `metadata.personaTypes` (APP / AGENT); `THINKING BLOCK` and the
 * other code-channel chips name the surface the row posts.
 */
export function rowBadges(
  step: ScenarioMessage,
  state: StepRunState,
  personaTypes: Record<string, string>,
): RowBadge[] {
  const badges: RowBadge[] = [];
  if (state === 'next') badges.push({ label: 'CURRENT', tone: 'brand' });

  const role = step.user ? personaTypes[step.user] : undefined;
  if (role === 'app') badges.push({ label: 'APP', tone: 'info' });
  else if (role === 'agent') badges.push({ label: 'AGENT', tone: 'info' });

  if (step.type === 'code_channel_stream') {
    badges.push({ label: 'THINKING BLOCK', tone: 'brand', icon: 'sparkle' });
  } else if (step.type && CODE_CHANNEL_BADGE[step.type]) {
    badges.push({ label: CODE_CHANNEL_BADGE[step.type]!, tone: 'neutral' });
  } else if (step.type === 'question') {
    badges.push({ label: 'QUESTION', tone: 'neutral' });
  } else if (step.type === 'button') {
    badges.push({ label: 'BUTTON', tone: 'neutral' });
  } else if (step.type === 'invite') {
    badges.push({ label: 'INVITE', tone: 'neutral' });
  } else if (step.type === 'await_mention') {
    badges.push({ label: 'AWAIT', tone: 'warning' });
  } else if (step.type === 'image') {
    badges.push({ label: 'IMAGE', tone: 'neutral' });
  } else if (step.type === 'onboarding_table') {
    badges.push({ label: 'ONBOARDING', tone: 'neutral' });
  } else if (step.type === 'block') {
    badges.push({ label: 'BLOCK KIT', tone: 'neutral' });
  }

  return badges;
}
