import { create } from 'zustand';

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'danger' | 'celebrate';
  emoji?: string;
  action?: { label: string; onClick: () => void };
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (t: Omit<ToastItem, 'id' | 'duration'> & { duration?: number }) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push: (t) => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { duration: t.action ? 6000 : 3500, ...t, id }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export const toast = (t: Parameters<ToastState['push']>[0]) => useToasts.getState().push(t);
export const undoToast = (title: string, onUndo: () => void, emoji?: string) =>
  toast({ title, emoji, action: { label: 'Undo', onClick: onUndo } });
