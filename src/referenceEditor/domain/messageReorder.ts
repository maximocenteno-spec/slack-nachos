/** A global send-order move. Channel destinations and message IDs stay intact. */
export function reorderedIds(ids: Array<number | string>, source: number | string, target: number | string, position: 'before' | 'after'): Array<number | string> | null {
  if (source === target || !ids.includes(source) || !ids.includes(target)) return null;
  const next = ids.filter(id => id !== source);
  const at = next.indexOf(target) + (position === 'after' ? 1 : 0);
  next.splice(at, 0, source);
  return next.every((id, index) => id === ids[index]) ? null : next;
}
