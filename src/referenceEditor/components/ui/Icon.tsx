import type { ReactNode } from 'react';

/**
 * One 20px outline icon family for the whole Run screen (Ticket 001, R5).
 * Every glyph is authored on a 24×24 grid, stroked with `currentColor`, so a
 * feature never scatters inline SVG. Size maps to `--sdc-icon-size-*`
 * (`md` = 20px, the design default); color is inherited from the parent's
 * `color`.
 */
export type IconName =
  | 'play'
  | 'edit'
  | 'sliders'
  | 'broom'
  | 'clock'
  | 'trash'
  | 'arrow-right'
  | 'undo'
  | 'skip'
  | 'chevron-right'
  | 'chevron-down'
  | 'sparkle'
  | 'check'
  | 'monitor'
  | 'presentation'
  | 'lock'
  | 'users'
  | 'hash'
  | 'apps'
  | 'robot'
  | 'info'
  | 'plus'
  | 'copy'
  | 'grip'
  | 'more'
  | 'eye'
  | 'chevron-up'
  | 'link'
  | 'search'
  | 'warning'
  | 'close'
  | 'grid'
  | 'layers'
  | 'user'
  | 'shield'
  | 'archive'
  | 'arrow-left'
  | 'paperclip'
  | 'bolt'
  | 'download'
  | 'upload'
  | 'file'
  | 'reorder';

export type IconSize = 'sm' | 'md' | 'lg';

const ICONS: Record<IconName, ReactNode> = {
  paperclip: <path d="M21.4 11.6l-9.2 9.2a6 6 0 0 1-8.5-8.5l10-10a4 4 0 0 1 5.7 5.7l-10 10a2 2 0 0 1-2.8-2.8l9.2-9.2" />,
  play: <path d="M7 5.5v13l11-6.5z" />,
  edit: (
    <>
      <path d="M4 16.5V20h3.5L18 9.5l-3.5-3.5z" />
      <path d="M13 7l4 4" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h6" />
      <circle cx="12" cy="6" r="2" />
      <path d="M14 6h6" />
      <path d="M4 12h10" />
      <circle cx="16" cy="12" r="2" />
      <path d="M18 12h2" />
      <path d="M4 18h3" />
      <circle cx="9" cy="18" r="2" />
      <path d="M11 18h9" />
    </>
  ),
  broom: (
    <>
      <path d="M19 4l-8 8" />
      <path d="M9.5 9.5l5 5" />
      <path d="M11 12l-6 3 1.5 5.5 7-3.5z" />
      <path d="M7 15.7l1 4.3M9.3 14.5l1 4.3M11.6 13.4l1 4.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  'arrow-right': (
    <>
      <path d="M4 12h15" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  undo: (
    <>
      <path d="M9 7L4 12l5 5" />
      <path d="M4 12h9a6 6 0 0 1 6 6v1" />
    </>
  ),
  skip: (
    <>
      <path d="M6 5l9 7-9 7z" />
      <path d="M18 5v14" />
    </>
  ),
  'chevron-right': <path d="M9 6l6 6-6 6" />,
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  sparkle: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M18 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </>
  ),
  check: <path d="M5 12l4.5 4.5L19 7" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M9 20h6" />
      <path d="M12 16v4" />
    </>
  ),
  presentation: (
    <>
      <rect x="3" y="4" width="18" height="11" rx="1.5" />
      <path d="M8 19l4-4 4 4" />
      <path d="M8.5 10.5l2.5-2 2 1.5 2.5-3" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M4 20c0-3 2.5-5 5-5s5 2 5 5" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5" />
      <path d="M15 15c2.5 0 5 2 5 5" />
    </>
  ),
  hash: (
    <>
      <path d="M6 9h14" />
      <path d="M4 15h14" />
      <path d="M10 4L8 20" />
      <path d="M16 4l-2 16" />
    </>
  ),
  apps: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <rect x="14" y="14" width="6" height="6" rx="1" />
    </>
  ),
  robot: (
    <>
      <rect x="5" y="8" width="14" height="10" rx="2" />
      <path d="M12 4v4" />
      <circle cx="12" cy="4" r="1" />
      <circle cx="9.5" cy="13" r="1" />
      <circle cx="14.5" cy="13" r="1" />
      <path d="M3 12v3M21 12v3" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h8" />
    </>
  ),
  grip: (
    <>
      <circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  'chevron-up': <path d="M6 15l6-6 6 6" />,
  // Same path as slack-control-panel-v2's Icon `bolt` (chained steps).
  bolt: <path d="M13 2L4 14h7l-1 8 10-12h-7z" />,
  // Prototype additions (v2 has no download / upload / file glyphs yet).
  reorder: <path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  upload: <path d="M12 15V4M7 9l5-5 5 5M5 20h14" />,
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5" />
      <path d="M14 11a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4-4" />
    </>
  ),
  warning: (
    <>
      <path d="M12 4l9 15H3z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3l9 5-9 5-9-5z" />
      <path d="M3 13l9 5 9-5" />
      <path d="M3 17.5l9 5 9-5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5.5c0 4.2-3 7.4-7 8.5-4-1.1-7-4.3-7-8.5V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  archive: (
    <>
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M10 12h4" />
    </>
  ),
  'arrow-left': (
    <>
      <path d="M20 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </>
  ),
};

const SIZE_VAR: Record<IconSize, string> = {
  sm: 'var(--sdc-icon-size-sm)',
  md: 'var(--sdc-icon-size-md)',
  lg: 'var(--sdc-icon-size-lg)',
};

export interface IconProps {
  name: IconName;
  size?: IconSize;
  className?: string;
  /**
   * Accessible label. Omit for decorative icons (the default) — they are then
   * hidden from assistive tech, on the assumption an adjacent text label or the
   * wrapping control carries the name.
   */
  title?: string;
}

export function Icon({ name, size = 'md', className, title }: IconProps) {
  const dimension = SIZE_VAR[size];
  const decorative = title == null;
  return (
    <svg
      className={['sdc-icon', className].filter(Boolean).join(' ')}
      width={dimension}
      height={dimension}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : 'img'}
      focusable={false}
    >
      {title ? <title>{title}</title> : null}
      {ICONS[name]}
    </svg>
  );
}
