export interface LogPanelRect { left: number; top: number; width: number; height: number }
export interface LogPanelBounds { width: number; height: number }
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export function fitLogPanel(rect: LogPanelRect, bounds: LogPanelBounds): LogPanelRect {
  const width = clamp(rect.width, 1, Math.max(1, bounds.width));
  const height = clamp(rect.height, 1, Math.max(1, bounds.height));
  return { width, height, left: clamp(rect.left, 0, Math.max(0, bounds.width - width)), top: clamp(rect.top, 0, Math.max(0, bounds.height - height)) };
}
export function resizeLogPanel(rect: LogPanelRect, dx: number, dy: number, bounds: LogPanelBounds): LogPanelRect {
  const maxWidth = Math.max(1, bounds.width - rect.left);
  const maxHeight = Math.max(1, bounds.height - rect.top);
  return fitLogPanel({ ...rect, width: clamp(rect.width + dx, Math.min(320, maxWidth), maxWidth), height: clamp(rect.height + dy, Math.min(220, maxHeight), maxHeight) }, bounds);
}
