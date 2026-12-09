import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { DateKey } from '@/lib/types';

/**
 * Focus timer state. Persisted to sessionStorage so it survives navigation and reloads
 * within the tab. Time is derived from timestamps, so it stays accurate in background tabs.
 */
interface FocusState {
  habitId: string | null;
  date: DateKey | null;
  durationMin: number;
  startedAt: number | null; // when running
  elapsedMs: number; // accumulated before the current run
  minimized: boolean;
  start: (habitId: string, minutes: number, date: DateKey) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setMinimized: (m: boolean) => void;
}

export const useFocus = create<FocusState>()(
  persist(
    (set, get) => ({
      habitId: null,
      date: null,
      durationMin: 25,
      startedAt: null,
      elapsedMs: 0,
      minimized: false,
      start: (habitId, minutes, date) => set({ habitId, date, durationMin: minutes, startedAt: Date.now(), elapsedMs: 0, minimized: false }),
      pause: () => {
        const s = get();
        if (!s.startedAt) return;
        set({ elapsedMs: s.elapsedMs + (Date.now() - s.startedAt), startedAt: null });
      },
      resume: () => set({ startedAt: Date.now() }),
      reset: () => set({ habitId: null, date: null, startedAt: null, elapsedMs: 0 }),
      setMinimized: (minimized) => set({ minimized }),
    }),
    { name: 'sprig-focus', storage: createJSONStorage(() => sessionStorage) },
  ),
);

export function focusElapsed(s: Pick<FocusState, 'startedAt' | 'elapsedMs'>, now = Date.now()) {
  return s.elapsedMs + (s.startedAt ? now - s.startedAt : 0);
}
