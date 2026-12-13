import { create } from 'zustand';

/** Ephemeral UI state (not persisted): which global dialogs/panels are open. */
interface UIState {
  editor: { open: boolean; habitId?: string; templateId?: string };
  palette: boolean;
  shortcuts: boolean;
  coach: boolean;
  review: boolean;
  share: boolean;
  breakDialog: boolean;
  /** When set, the break dialog rests only this habit. */
  breakHabitId: string | null;
  drawer: boolean;
  dayPanel: string | null;
  /** How many right-side sheets are open (toasts step aside for them). */
  sheets: number;
  openEditor: (o?: { habitId?: string; templateId?: string }) => void;
  closeEditor: () => void;
  set: (p: Partial<Omit<UIState, 'set' | 'openEditor' | 'closeEditor'>>) => void;
}

export const useUI = create<UIState>((set) => ({
  editor: { open: false },
  palette: false,
  shortcuts: false,
  coach: false,
  review: false,
  share: false,
  breakDialog: false,
  breakHabitId: null,
  drawer: false,
  dayPanel: null,
  sheets: 0,
  openEditor: (o = {}) => set({ editor: { open: true, ...o } }),
  closeEditor: () => set((s) => ({ editor: { ...s.editor, open: false } })),
  set: (p) => set(p),
}));
