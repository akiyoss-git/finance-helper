import { create } from 'zustand';

export type ToastKind = 'success' | 'error' | 'info';

interface ToastState {
  message: string | null;
  kind: ToastKind;
  seq: number;
  show: (message: string, kind?: ToastKind) => void;
  hide: () => void;
}

export const useToast = create<ToastState>((set) => ({
  message: null,
  kind: 'success',
  seq: 0,
  show: (message, kind = 'success') => set((s) => ({ message, kind, seq: s.seq + 1 })),
  hide: () => set({ message: null }),
}));

export function showToast(message: string, kind: ToastKind = 'success'): void {
  useToast.getState().show(message, kind);
}
