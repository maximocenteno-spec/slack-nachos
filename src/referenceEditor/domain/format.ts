import type { ScenarioMessage } from '@shared/types';

/**
 * Presentation helpers shared by the timeline rows. These mirror what the server
 * actually posts — the timeline is a *preview* of Slack, so anywhere it guesses,
 * it guesses the same way `sendToSlack` does.
 */

/**
 * Slack renders `:shortcode:` emoji; map the handful common in demo scripts.
 * Single source of truth — also feeds the composer's emoji picker.
 */
export const EMOJI: Record<string, string> = {
  ':white_check_mark:': '✅',
  ':heavy_check_mark:': '✔️',
  ':rocket:': '🚀',
  ':tada:': '🎉',
  ':eyes:': '👀',
  ':warning:': '⚠️',
  ':x:': '❌',
  ':thumbsup:': '👍',
  ':sparkles:': '✨',
  ':robot_face:': '🤖',
  ':raised_hands:': '🙌',
  ':star-struck:': '🤩',
  ':starry_eyes:': '🤩',
  ':space_invader:': '👾',
  ':fire:': '🔥',
  ':heart:': '❤️',
};

export const emojify = (text: string | undefined | null): string =>
  String(text ?? '').replace(/:[a-z0-9_+-]+:/g, (code) => EMOJI[code] || code);

/** Render `<@U123>` / `<@U123|label>` as `@Name` using the server's mention map. */
export const formatMentions = (
  text: string | undefined | null,
  mentionNames: Record<string, string>,
): string =>
  String(text ?? '').replace(
    /<@([A-Z0-9]+)(?:\|([^>]+))?>/g,
    (_, id: string, label: string) => `@${mentionNames[id] || label || id}`,
  );

const AVATAR_COLORS = [
  '#4a154b',
  '#007a5a',
  '#1264a3',
  '#e01e5a',
  '#ecb22e',
  '#2eb67d',
  '#36c5f0',
  '#611f69',
];

/** Slack-style square avatar colour: stable per persona name. */
export function avatarColor(name: string | undefined): string {
  const key = name || '?';
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
}

export const avatarInitial = (name: string | undefined): string =>
  (name || '?').trim().charAt(0) || '?';

/**
 * A button row's pill label, resolved the way the server does
 * (`buildButtonBlocks` / `runButtonUpdate`): `button.text` then the message text.
 * An `updates:` step falls back to the button it is pressing.
 */
export function buttonLabel(msg: ScenarioMessage, steps: ScenarioMessage[]): string {
  const original =
    msg.updates != null ? steps.find((s) => s.id === msg.updates) || ({} as ScenarioMessage) : msg;
  return msg.button?.text || original.button?.text || original.text || 'Button';
}

/** Resolve a Slack user id to something human for the invite / await rows. */
export function inviteeName(
  id: string,
  userNames: Record<string, string>,
  idToPersona: Record<string, string>,
): string {
  return userNames[id] || idToPersona[id] || id;
}

/** Invert `metadata.userIds` (persona → id) into id → persona. */
export function buildIdToPersona(userIds: Record<string, string> | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  Object.entries(userIds || {}).forEach(([persona, id]) => {
    map[id] = persona;
  });
  return map;
}

/**
 * Code-channel display names keyed by sessionId, harvested from the create steps,
 * so a later step targeting a channel by `targetCodeChannel` shows that channel's
 * name instead of falling back to the generic "Timeline" bucket.
 */
export function buildCodeChannelNames(steps: ScenarioMessage[]): Record<string, string> {
  const names: Record<string, string> = {};
  for (const step of steps) {
    if (step.type === 'code_channel_create' && step.codeChannel?.sessionId) {
      names[step.codeChannel.sessionId] = step.codeChannel.name || step.codeChannel.sessionId;
    }
  }
  return names;
}
