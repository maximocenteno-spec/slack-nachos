import { create } from 'zustand';
import type { HoldKind } from '@shared/types';

export type RunAction = 'next' | 'undo' | 'sendNow' | 'reset' | 'skip' | 'startFrom';

export type PreviewMode = 'select' | 'jump';

export interface Hold {
  stepId: number | null;
  kind: HoldKind;
  label: string | null;
  waitShort: string | null;
}

export interface RunError {
  action: 'send' | 'undo' | 'refresh' | 'sendNow' | 'reset' | 'skip' | 'startFrom';
  message: string;
}

interface RunState {
  pending: RunAction | null;
  /** Step being posted out of order with Send now. */
  sendingNowId: number | null;
  startFromBeat: number | null;
  /** The server is waiting for a real person to act in Slack. */
  hold: Hold | null;
  error: RunError | null;
  sendAutomatically: boolean;
  includeChained: boolean;
  previewBeat: number | null;
  /** Scenario file `previewBeat` belongs to, so a demo switch cannot reuse it. */
  previewFile: string | null;
  previewMode: PreviewMode | null;
  /** Bumps on every jump so the timeline scrolls again to the same beat. */
  previewRequest: number;
  setPending: (pending: RunAction | null) => void;
  setSendingNowId: (id: number | null) => void;
  setStartFromBeat: (beat: number | null) => void;
  setHold: (hold: Hold | null) => void;
  setError: (error: RunError | null) => void;
  setSendAutomatically: (sendAutomatically: boolean) => void;
  setIncludeChained: (includeChained: boolean) => void;
  setPreview: (beat: number | null, file: string | null, mode?: PreviewMode) => void;
}

export const useRunStore = create<RunState>((set) => ({
  pending: null,
  sendingNowId: null,
  startFromBeat: null,
  hold: null,
  error: null,
  sendAutomatically: false,
  includeChained: true,
  previewBeat: null,
  previewFile: null,
  previewMode: null,
  previewRequest: 0,
  setPending: (pending) => set({ pending }),
  setSendingNowId: (sendingNowId) => set({ sendingNowId }),
  setStartFromBeat: (startFromBeat) => set({ startFromBeat }),
  setHold: (hold) => set({ hold }),
  setError: (error) => set({ error }),
  setSendAutomatically: (sendAutomatically) => set({ sendAutomatically }),
  setIncludeChained: (includeChained) => set({ includeChained }),
  setPreview: (previewBeat, previewFile, previewMode = 'jump') =>
    set((state) => ({
      previewBeat,
      previewFile,
      previewMode: previewBeat === null ? null : previewMode,
      previewRequest: state.previewRequest + 1,
    })),
}));
