/** Lookups that turn Slack ids into readable labels. */
export interface SlackNames {
  mentionNames: Record<string, string>;
  channelNames: Record<string, string>;
}

/** `channels` is the scenario's `metadata.channels` (key → id) map. */
export const buildSlackNames = (
  mentionNames: Record<string, string>,
  channels: Record<string, string> = {},
): SlackNames => ({
  mentionNames,
  channelNames: Object.fromEntries(Object.entries(channels).map(([key, id]) => [id, key])),
});
