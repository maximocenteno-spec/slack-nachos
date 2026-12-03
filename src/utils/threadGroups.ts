import type { TimelineEntry, TimelineRow } from './timeline';
export interface ThreadEntry { kind: 'thread-group'; beat: number; rows: TimelineRow[]; }
/** Group adjacent replies without changing the scenario order or playback model. */
export function groupThreadEntries(entries: TimelineEntry[]): (TimelineEntry | ThreadEntry)[] {
  const grouped: (TimelineEntry | ThreadEntry)[] = [];
  for (const entry of entries) {
    if (entry.kind !== 'row' || entry.message.replyTo == null) { grouped.push(entry); continue; }
    const last = grouped[grouped.length - 1];
    if (last?.kind === 'thread-group' && last.rows[0]?.message.replyTo === entry.message.replyTo && last.rows[0]?.history === entry.history) last.rows.push(entry);
    else grouped.push({ kind: 'thread-group', beat: entry.beat, rows: [entry] });
  }
  return grouped;
}
