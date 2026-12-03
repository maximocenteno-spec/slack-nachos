export interface DiffSegment { text: string; changed: boolean; }
export interface WordDiff { before: DiffSegment[]; after: DiffSegment[]; }
const tokenize = (text: string) => text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
const append = (parts: DiffSegment[], text: string, changed: boolean) => {
  if (!text) return;
  const last = parts[parts.length - 1];
  if (last?.changed === changed) last.text += text;
  else parts.push({ text, changed });
};

/** Preserve original whitespace while highlighting only inserted and removed tokens. */
export function wordDiff(beforeText: string, afterText: string): WordDiff {
  const before = tokenize(beforeText), after = tokenize(afterText);
  let prefix = 0, suffix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) prefix++;
  while (suffix < before.length - prefix && suffix < after.length - prefix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;
  const a = before.slice(prefix, before.length - suffix), b = after.slice(prefix, after.length - suffix);
  const result: WordDiff = { before: [], after: [] };
  const start = before.slice(0, prefix).join('');
  append(result.before, start, false); append(result.after, start, false);
  // Keep very long imported content responsive; shared edges still remain unhighlighted.
  if ((a.length + 1) * (b.length + 1) > 400_000) {
    append(result.before, a.join(''), true); append(result.after, b.join(''), true);
  } else {
    const width = b.length + 1;
    const lengths = new Uint32Array((a.length + 1) * width);
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
      lengths[i * width + j] = a[i] === b[j] ? 1 + lengths[(i + 1) * width + j + 1]! : Math.max(lengths[(i + 1) * width + j]!, lengths[i * width + j + 1]!);
    }
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        append(result.before, a[i++]!, false); append(result.after, b[j++]!, false);
      } else if (i < a.length && (j === b.length || lengths[(i + 1) * width + j]! >= lengths[i * width + j + 1]!)) append(result.before, a[i++]!, true);
      else append(result.after, b[j++]!, true);
    }
  }
  const end = suffix ? before.slice(before.length - suffix).join('') : '';
  append(result.before, end, false); append(result.after, end, false);
  return result;
}
