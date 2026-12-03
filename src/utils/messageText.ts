/** Slack shortcode → glyph map used by previews and the message composer emoji picker. */
export const EMOJI_MAP: Record<string, string> = {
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
  ':space_invader:': '👾',
  ':fire:': '🔥',
  ':heart:': '❤️',
};

const AVATAR_COLORS = [
  'var(--sdc-purple-700)',
  'var(--sdc-green-700)',
  'var(--sdc-blue-700)',
  'var(--sdc-red-600)',
  'var(--sdc-amber-700)',
  'var(--sdc-green-600)',
  'var(--sdc-violet-600)',
  'var(--sdc-red-700)',
];

export const emojify = (text: string): string =>
  text.replace(/:[a-z0-9_+-]+:/g, (code) => EMOJI_MAP[code] ?? code);

export const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
};
