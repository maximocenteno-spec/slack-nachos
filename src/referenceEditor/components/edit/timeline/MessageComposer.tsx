import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EMOJI } from '../../../domain/format';
import {
  insertAt,
  insertLink,
  toggleBullet,
  toggleInline,
  type EditResult,
} from '../../../domain/mrkdwnEdit';

/**
 * The in-card message composer: a Slack-style formatting toolbar over a plain
 * textarea that edits the message's **mrkdwn source** directly (no rich-text
 * editor). The collapsed card renders the same source as formatted text
 * (`MrkdwnBlocks`), so reopening restores exactly what was typed.
 *
 * Toolbar: Bold *x* · Italic _x_ | Link <url|text> · Bulleted list "• " | Emoji · Code `x`
 * Emoji inserts the Slack `:shortcode:` (from the shared EMOJI map in
 * domain/format.ts), so the source stays valid mrkdwn and renders as the glyph.
 *
 * Selection handling: the last selection is tracked on every select / keyup /
 * click, and tools read it from the textarea at the moment they run (or from
 * the tracked copy when focus has moved to the toolbar or the emoji popover),
 * so formatting is never applied to an outdated selection.
 */
type Tool = 'bold' | 'italic' | 'link' | 'bullet' | 'emoji' | 'code';

const svg = (children: ReactNode, width = 2) => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

const TOOLS: Array<{ tool: Tool; label: string; key?: string; icon: ReactNode } | 'sep'> = [
  { tool: 'bold', label: 'Bold', key: 'b', icon: svg(<><path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" /><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z" /></>, 2.4) },
  { tool: 'italic', label: 'Italic', key: 'i', icon: svg(<path d="M10 5h8M6 19h8M14 5l-4 14" />) },
  'sep',
  { tool: 'link', label: 'Link', icon: svg(<><path d="M10 13a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5" /><path d="M14 11a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5" /></>) },
  { tool: 'bullet', label: 'Bulleted list', icon: svg(<><path d="M10 6h10M10 12h10M10 18h10" /><circle cx="5" cy="6" r="1" /><circle cx="5" cy="12" r="1" /><circle cx="5" cy="18" r="1" /></>) },
  'sep',
  { tool: 'emoji', label: 'Emoji', icon: svg(<><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" /><path d="M9 9.5h.01M15 9.5h.01" strokeWidth={2.6} /></>) },
  { tool: 'code', label: 'Code', icon: svg(<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />) },
];

/** The picker shows the emoji the app already knows how to render (one entry per glyph). */
const EMOJI_CHOICES: Array<{ code: string; glyph: string }> = (() => {
  const seen = new Set<string>();
  return Object.entries(EMOJI)
    .filter(([, glyph]) => (seen.has(glyph) ? false : (seen.add(glyph), true)))
    .map(([code, glyph]) => ({ code, glyph }));
})();

export interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  autoFocus?: boolean;
  label: string;
}

export function MessageComposer({ value, onChange, placeholder, invalid, autoFocus, label }: MessageComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<{ start: number; end: number }>({ start: value.length, end: value.length });
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    const el = ref.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
    if (el) selection.current = { start: el.value.length, end: el.value.length };
  }, [autoFocus]);

  // Auto-grow so the composer is only as tall as the text.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  // Opening the popover changes the available width after its first render.
  // Remeasure wrapping so a narrow initial measurement cannot leave a tall editor.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastWidth = -1;
    const observer = new ResizeObserver(() => {
      const width = el.getBoundingClientRect().width;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Close the emoji popover on outside click / Escape.
  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!emojiRef.current?.contains(event.target as Node)) setEmojiOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setEmojiOpen(false);
        ref.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    emojiRef.current?.querySelector<HTMLButtonElement>('.sdc-emoji__item')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [emojiOpen]);

  /** Current selection: live from the textarea when focused, else the last tracked one. */
  const currentSelection = () => {
    const el = ref.current;
    if (el && document.activeElement === el) return { start: el.selectionStart, end: el.selectionEnd };
    const max = (el?.value ?? value).length;
    return {
      start: Math.min(selection.current.start, max),
      end: Math.min(selection.current.end, max),
    };
  };
  const remember = () => {
    const el = ref.current;
    if (el) selection.current = { start: el.selectionStart, end: el.selectionEnd };
  };

  const apply = (result: EditResult) => {
    onChange(result.text);
    selection.current = { start: result.start, end: result.end };
    // After React commits the new value, restore focus + selection.
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(result.start, result.end);
    });
  };

  const run = (tool: Tool) => {
    const text = ref.current?.value ?? value; // never act on a stale prop value
    const { start, end } = currentSelection();
    switch (tool) {
      case 'bold':
      case 'italic':
      case 'code':
        apply(toggleInline(text, start, end, tool));
        return;
      case 'bullet':
        apply(toggleBullet(text, start, end));
        return;
      case 'link': {
        const url = window.prompt('Link URL', 'https://');
        if (!url || url === 'https://') {
          ref.current?.focus();
          return;
        }
        apply(insertLink(text, start, end, url.trim()));
        return;
      }
      case 'emoji':
        remember();
        setEmojiOpen((open) => !open);
        return;
    }
  };

  const pickEmoji = (code: string) => {
    const text = ref.current?.value ?? value;
    const { start, end } = currentSelection();
    setEmojiOpen(false);
    apply(insertAt(text, start, end, code));
  };

  return (
    <div className={`sdc-composer${invalid ? ' sdc-composer--invalid' : ''}`}>
      <div className="sdc-composer__toolbar" role="toolbar" aria-label="Text formatting">
        {TOOLS.map((item, i) =>
          item === 'sep' ? (
            <span key={`sep-${i}`} className="sdc-composer__sep" aria-hidden />
          ) : (
            <span key={item.tool} className={item.tool === 'emoji' ? 'sdc-emoji' : undefined} ref={item.tool === 'emoji' ? emojiRef : undefined}>
              <button
                type="button"
                className="sdc-composer__tool"
                aria-label={item.label}
                aria-haspopup={item.tool === 'emoji' ? 'dialog' : undefined}
                aria-expanded={item.tool === 'emoji' ? emojiOpen : undefined}
                aria-pressed={item.tool === 'emoji' ? emojiOpen : undefined}
                title={item.key ? `${item.label} (⌘${item.key.toUpperCase()})` : item.label}
                onMouseDown={(event) => event.preventDefault()} // keep the textarea selection
                onClick={() => run(item.tool)}
              >
                {item.icon}
              </button>
              {item.tool === 'emoji' && emojiOpen ? (
                <div className="sdc-emoji__popover" role="dialog" aria-label="Insert emoji">
                  {EMOJI_CHOICES.map(({ code, glyph }) => (
                    <button
                      key={code}
                      type="button"
                      className="sdc-emoji__item"
                      title={code}
                      aria-label={code.replace(/:/g, '').replace(/_/g, ' ')}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => pickEmoji(code)}
                    >
                      {glyph}
                    </button>
                  ))}
                </div>
              ) : null}
            </span>
          ),
        )}
      </div>
      <textarea
        ref={ref}
        rows={1}
        className="sdc-composer__input"
        aria-label={label}
        aria-invalid={invalid || undefined}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          selection.current = { start: event.target.selectionStart, end: event.target.selectionEnd };
        }}
        onSelect={remember}
        onKeyUp={remember}
        onMouseUp={remember}
        onBlur={remember}
        onKeyDown={(event) => {
          if (!(event.metaKey || event.ctrlKey)) return;
          const key = event.key.toLowerCase();
          if (key === 'b' || key === 'i') {
            event.preventDefault();
            run(key === 'b' ? 'bold' : 'italic');
          }
        }}
      />
    </div>
  );
}
