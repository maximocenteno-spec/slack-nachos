import { create } from 'zustand';

interface LogWindowState {
  isOpen: boolean;
  focusRequest: number;
  open: () => void;
  close: () => void;
}
export const useLogWindowStore = create<LogWindowState>(set => ({
  isOpen: false,
  focusRequest: 0,
  open: () => set(state => ({ isOpen: true, focusRequest: state.focusRequest + 1 })),
  close: () => set({ isOpen: false }),
}));
