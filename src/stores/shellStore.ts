import { create } from "zustand";
import { useRunStore } from "./runStore";

/**
 * Shell chrome that is not owned by the server (layout modes, etc.).
 * Presenter Mode is a view of the same live Run session — a flag, not a route —
 * so entering/exiting never resets send progress, scroll, or the loaded scenario.
 */
interface ShellState {
  presenterMode: boolean;
  conversationPreviewOpen: boolean;
  setConversationPreviewOpen: (open: boolean) => void;
  /**
   * Show clock start (`Date.now()`). Null until the first message is sent;
   * survives mode switches; cleared on scenario reset or load.
   */
  showStartedAt: number | null;
  /** Auto-send setting restored when exiting Presenter Mode. */
  savedSendAutomatically: boolean | null;
  enterPresenterMode: () => void;
  exitPresenterMode: () => void;
  setPresenterMode: (on: boolean) => void;
  markShowStarted: () => void;
  resetShowTimer: () => void;
}

export const useShellStore = create<ShellState>((set, get) => ({
  // Scenarios open in Presenter Mode by default.
  presenterMode: true,
  conversationPreviewOpen: false,
  setConversationPreviewOpen: (conversationPreviewOpen) =>
    set({ conversationPreviewOpen }),
  showStartedAt: null,
  savedSendAutomatically: null,

  enterPresenterMode: () => {
    const run = useRunStore.getState();
    if (!get().presenterMode) {
      set({
        presenterMode: true,
        conversationPreviewOpen: false,
        setConversationPreviewOpen: (conversationPreviewOpen) =>
          set({ conversationPreviewOpen }),
        savedSendAutomatically: run.sendAutomatically,
      });
    }
    // Live show stays manual even if auto-send was on in Developer Mode.
    run.setSendAutomatically(false);
  },

  exitPresenterMode: () => {
    if (!get().presenterMode) return;
    const saved = get().savedSendAutomatically;
    set({ presenterMode: false, savedSendAutomatically: null });
    if (saved !== null) useRunStore.getState().setSendAutomatically(saved);
  },

  setPresenterMode: (on) => {
    if (on) get().enterPresenterMode();
    else get().exitPresenterMode();
  },

  markShowStarted: () => {
    if (get().showStartedAt != null) return;
    set({ showStartedAt: Date.now() });
  },

  resetShowTimer: () => set({ showStartedAt: null }),
}));
