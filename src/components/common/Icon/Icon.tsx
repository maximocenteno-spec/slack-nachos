import type { ReactNode } from 'react';
import styles from './Icon.classes';

export type IconName =
  | 'play'
  | 'pause'
  | 'edit'
  | 'eraser'
  | 'clock'
  | 'trash'
  | 'arrow-right'
  | 'arrow-left'
  | 'undo'
  | 'reset'
  | 'skip'
  | 'presentation'
  | 'lock'
  | 'chevron-up'
  | 'chevron-down'
  | 'chevron-right'
  | 'close'
  | 'copy'
  | 'more'
  | 'plus'
  | 'eye'
  | 'check'
  | 'check-circle'
  | 'alert'
  | 'grid'
  | 'sparkle'
  | 'bolt'
  | 'paperclip'
  | 'keyboard'
  | 'reply'
  | 'archive'
  | 'link'
  | 'grip'
  | 'info'
  | 'search'
  | 'switch'
  | 'expand'
  | 'send'
  | 'bold'
  | 'italic'
  | 'list'
  | 'code'
  | 'emoji'
  | 'quote'
  | 'download'
  | 'file';

export type IconSize = 'sm' | 'md' | 'lg';

const GLYPHS: Record<IconName, ReactNode> = {
  keyboard: <>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10" />
  </>,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth={3} /></>,
  play: <path d="M7 5.5v13l11-6.5z" />,
  edit: (
    <>
      <path d="M4 16.5V20h3.5L18 9.5l-3.5-3.5z" />
      <path d="M13 7l4 4" />
    </>
  ),
  eraser: (
    <>
      <path d="M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21" />
      <path d="m5.082 11.09 8.828 8.828" />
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
  'arrow-left': (
    <>
      <path d="M20 12H5" />
      <path d="M11 6l-6 6 6 6" />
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
  reset: (
    <>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </>
  ),
  skip: (
    <>
      <path d="M21 4v16" />
      <path d="M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" />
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
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  'chevron-up': <path d="M6 15l6-6 6 6" />,
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  'chevron-right': <path d="M9 6l6 6-6 6" />,
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h8" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  check: <path d="M5 12l4.5 4.5L19 7" />,
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 12.2 11 14.7 15.5 9.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 2.8 20.5h18.4z" />
      <path d="M12 9v5" />
      <path d="M12 17h.01" />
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
  sparkle: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M18 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </>
  ),
  paperclip: <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.9-9.9a4 4 0 0 1 5.66 5.66l-9.91 9.9a2 2 0 0 1-2.83-2.83l9.2-9.19" />,
  bolt: <path d="M13 2L4 14h7l-1 8 10-12h-7z" />,
  reply: (
    <>
      <path d="M4 5v6a4 4 0 0 0 4 4h12" />
      <path d="M15 10l5 5-5 5" />
    </>
  ),
  archive: (
    <>
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M10 12h4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5" />
      <path d="M14 11a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5" />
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
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4-4" />
    </>
  ),
  switch: (
    <>
      <path d="M4 12v-2a4 4 0 0 1 4-4h12" />
      <path d="M16.5 2.5L20 6l-3.5 3.5" />
      <path d="M20 12v2a4 4 0 0 1-4 4H4" />
      <path d="M7.5 14.5L4 18l3.5 3.5" />
    </>
  ),
  expand: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-7 7" />
      <path d="M10 20H4v-6" />
      <path d="M4 20l7-7" />
    </>
  ),
  send: (
    <>
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </>
  ),
  bold: (
    <>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" strokeWidth={2.4} />
      <path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z" strokeWidth={2.4} />
    </>
  ),
  italic: <path d="M10 5h8M6 19h8M14 5l-4 14" />,
  list: (
    <>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <circle cx="5" cy="6" r="1" />
      <circle cx="5" cy="12" r="1" />
      <circle cx="5" cy="18" r="1" />
    </>
  ),
  code: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />,
  emoji: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />
      <path d="M9 9.5h.01M15 9.5h.01" strokeWidth={2.6} />
    </>
  ),
  /** Three-line glyph from the composer mockup (emoji picker trigger). */
  quote: (
    <>
      <path d="M5 7h12" strokeWidth={2.5} />
      <path d="M5 12h14" strokeWidth={2.5} />
      <path d="M5 17h9" strokeWidth={2.5} />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
    </>
  ),
};

export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

const SIZE_CLASS: Record<IconSize, string> = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
};

/** Outline glyph. Color comes from the parent; size defaults to 20px. */
const Icon = ({ name, size = 'md' }: { name: IconName; size?: IconSize }) => {
  return (
    <svg
      className={`${styles.icon} ${SIZE_CLASS[size]}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
    >
      {GLYPHS[name]}
    </svg>
  );
};

export default Icon;
