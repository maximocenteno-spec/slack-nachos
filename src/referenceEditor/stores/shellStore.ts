import { create } from 'zustand';
export const useShellStore = create<{ announcement: string; announce: (text: string) => void }>(set => ({
  announcement: '', announce: announcement => set({ announcement }),
}));
