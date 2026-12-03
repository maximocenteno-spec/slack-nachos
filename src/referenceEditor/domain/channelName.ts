export const normalizeChannelName = (value: string) => value.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-');
export function channelNameError(name: string, existing: string[]): string | null {
  if (!name) return 'Enter a channel name.';
  if (name.length > 80 || !/^[a-z0-9][a-z0-9_-]*$/.test(name)) return 'Use up to 80 letters, numbers, hyphens, or underscores. Start with a letter or number.';
  if (existing.some(key => key.toLowerCase() === name)) return 'That channel already exists. Choose it from the dropdown.';
  return null;
}
