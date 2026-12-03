import { useEffect, type RefObject } from "react";

const scrollParent = (element: HTMLElement): HTMLElement => {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === "auto" || overflowY === "scroll") return parent;
    parent = parent.parentElement;
  }
  return document.scrollingElement instanceof HTMLElement
    ? document.scrollingElement
    : document.documentElement;
};

export interface UseTimelineAutoScrollOptions {
  rootRef: RefObject<HTMLElement | null>;
  suspended?: boolean;
  /** Presenter Mode: element wrapping the CURRENT row. */
  currentRef: RefObject<HTMLElement | null>;
  stickyRef?: RefObject<HTMLElement | null>;
  activePreview: number | null;
  currentBeat: number;
  previewRequest: number;
  presenter: boolean;
  /** Re-run when Presenter Mode's CURRENT beat changes. */
  presenterCurrentBeat?: number;
}

/**
 * Keeps the current (or previewed) timeline row in view.
 * Presenter Mode scrolls the CURRENT anchor; both modes leave room for the floating playback bar.
 */
export const useTimelineAutoScroll = ({
  suspended = false,
  rootRef,
  currentRef,
  stickyRef,
  activePreview,
  currentBeat,
  previewRequest,
  presenter,
  presenterCurrentBeat,
}: UseTimelineAutoScrollOptions) => {
  useEffect(() => {
    if (suspended) return;
    const root = rootRef.current;
    if (!root) return;

    const align = (): boolean => {
      const row = presenter
        ? currentRef.current
        : activePreview === null
          ? root.querySelector<HTMLElement>("[data-current]")
          : root.querySelector<HTMLElement>(`[data-beat="${activePreview}"]`);
      if (!row) return false;

      const scroller = scrollParent(root);
      const viewport = scroller.getBoundingClientRect();
      const bar = stickyRef?.current;
      const dock = bar?.hasAttribute("data-runner-dock")
        ? bar.getBoundingClientRect()
        : null;
      const viewTop = viewport.top + 12;
      const viewBottom = dock
        ? Math.min(viewport.bottom, dock.top - 16)
        : viewport.bottom - 12;
      const { top, bottom } = row.getBoundingClientRect();
      if (top >= viewTop && bottom <= viewBottom) return true;

      // Align tall cards at the top; otherwise scroll only enough to reveal the row.
      const delta =
        top < viewTop || bottom - top > viewBottom - viewTop
          ? top - viewTop
          : bottom - viewBottom;
      scroller.scrollTo({
        top: Math.max(0, scroller.scrollTop + delta),
        behavior: "smooth",
      });
      return true;
    };

    if (align()) return;
    const frame = requestAnimationFrame(align);
    return () => cancelAnimationFrame(frame);
  }, [
    suspended,
    rootRef,
    currentRef,
    stickyRef,
    activePreview,
    currentBeat,
    previewRequest,
    presenter,
    presenterCurrentBeat,
  ]);
};
