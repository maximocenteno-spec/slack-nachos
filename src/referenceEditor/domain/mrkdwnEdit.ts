/**
 * Pure Slack-mrkdwn editing operations for the MessageComposer (no DOM).
 * Every function takes the text + a [start, end) selection and returns the new
 * text with the selection to restore, so they're easy to test in isolation.
 *
 * Rules (match how Slack renders mrkdwn):
 *  - Inline marks (*bold*, _italic_, `code`) never span a line break, and must
 *    hug the text — so the selection is trimmed of surrounding whitespace /
 *    newlines and a multi-line selection is formatted line by line.
 *  - A selection that ends right after a newline does NOT include the next line.
 *  - Line prefixes (bullet) apply to each non-empty line; on an empty line the
 *    prefix is inserted and the caret placed after it.
 */
export type InlineMark = 'bold' | 'italic' | 'code';
export interface EditResult {
  text: string;
  start: number;
  end: number;
}

const MARK: Record<InlineMark, string> = { bold: '*', italic: '_', code: '`' };
const BULLET = '• ';

/** Shrink [start, end) so it doesn't start/end on whitespace or newlines. */
export function trimSelection(text: string, start: number, end: number): [number, number] {
  let s = start;
  let e = end;
  while (s < e && /\s/.test(text[s]!)) s++;
  while (e > s && /\s/.test(text[e - 1]!)) e--;
  return [s, e];
}

/** Toggle an inline mark around the selection (per line when it spans lines). */
export function toggleInline(text: string, start: number, end: number, mark: InlineMark): EditResult {
  const m = MARK[mark];
  const [s, e] = trimSelection(text, start, end);

  // Collapsed caret: insert an empty pair and put the caret between them.
  if (s === e) {
    // Caret just inside an empty pair → remove it (toggle off).
    if (text.slice(s - 1, s) === m && text.slice(s, s + 1) === m) {
      return { text: text.slice(0, s - 1) + text.slice(s + 1), start: s - 1, end: s - 1 };
    }
    return { text: text.slice(0, s) + m + m + text.slice(s), start: s + 1, end: s + 1 };
  }

  const selected = text.slice(s, e);

  // Already wrapped (outside the selection or inside it) → unwrap.
  if (text.slice(s - 1, s) === m && text.slice(e, e + 1) === m) {
    return { text: text.slice(0, s - 1) + selected + text.slice(e + 1), start: s - 1, end: e - 1 };
  }
  if (selected.length >= 2 && selected.startsWith(m) && selected.endsWith(m) && !selected.includes('\n')) {
    const inner = selected.slice(1, -1);
    return { text: text.slice(0, s) + inner + text.slice(e), start: s, end: s + inner.length };
  }

  // Wrap — each non-empty line separately, so marks never cross a line break.
  const wrapped = selected
    .split('\n')
    .map((line) => {
      const lead = line.match(/^\s*/)![0];
      const trail = line.match(/\s*$/)![0];
      const core = line.slice(lead.length, line.length - trail.length);
      return core ? `${lead}${m}${core}${m}${trail}` : line;
    })
    .join('\n');
  // Single line: keep the TEXT selected (inside the marks), so a second click toggles off.
  if (!selected.includes('\n')) {
    return { text: text.slice(0, s) + wrapped + text.slice(e), start: s + 1, end: e + 1 };
  }
  return { text: text.slice(0, s) + wrapped + text.slice(e), start: s, end: s + wrapped.length };
}

/** Line range [lineStart, lineEnd) covered by the selection (excluding a trailing newline). */
function lineRange(text: string, start: number, end: number): [number, number] {
  let e = end;
  // A selection ending right after "\n" (e.g. triple-click) doesn't touch the next line.
  if (e > start && text[e - 1] === '\n') e--;
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const nl = text.indexOf('\n', e);
  const lineEnd = nl === -1 ? text.length : nl;
  return [lineStart, lineEnd];
}

/** Toggle "• " bullets on the selected lines. */
export function toggleBullet(text: string, start: number, end: number): EditResult {
  const [ls, le] = lineRange(text, start, end);
  const block = text.slice(ls, le);
  const lines = block.split('\n');
  const nonEmpty = lines.filter((l) => l.trim() !== '' && l.trim() !== '•');

  // Single empty line (or a bare "• "): add / remove the bullet, caret after it.
  if (nonEmpty.length === 0) {
    if (block.startsWith(BULLET) || block.trim() === '•') {
      const rest = block.replace(/^•\s?/, '');
      return { text: text.slice(0, ls) + rest + text.slice(le), start: ls, end: ls };
    }
    const next = BULLET + block;
    return { text: text.slice(0, ls) + next + text.slice(le), start: ls + BULLET.length, end: ls + BULLET.length };
  }

  const allBulleted = nonEmpty.every((l) => l.startsWith(BULLET));
  const next = lines
    .map((l) => {
      if (l.trim() === '') return l; // never bullet blank lines
      return allBulleted ? l.slice(BULLET.length) : l.startsWith(BULLET) ? l : BULLET + l;
    })
    .join('\n');
  // Keep a collapsed caret collapsed (shifted by what changed before it on its line).
  if (start === end) {
    const delta = next.length - block.length;
    const caret = Math.max(ls, Math.min(ls + next.length, start + (lines.length === 1 ? delta : 0)));
    return { text: text.slice(0, ls) + next + text.slice(le), start: caret, end: caret };
  }
  return { text: text.slice(0, ls) + next + text.slice(le), start: ls, end: ls + next.length };
}

/** Replace the selection with `<url|label>` (label = selection, or the URL itself). */
export function insertLink(text: string, start: number, end: number, url: string): EditResult {
  const [s, e] = trimSelection(text, start, end);
  const label = text.slice(s, e).replace(/\n+/g, ' ');
  const link = label ? `<${url}|${label}>` : `<${url}>`;
  return { text: text.slice(0, s) + link + text.slice(e), start: s, end: s + link.length };
}

/** Insert text (e.g. an emoji shortcode) at the caret, replacing any selection. */
export function insertAt(text: string, start: number, end: number, insert: string): EditResult {
  const caret = start + insert.length;
  return { text: text.slice(0, start) + insert + text.slice(end), start: caret, end: caret };
}
