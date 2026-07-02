import { create } from 'zustand';

/**
 * Global invalidation counter for DB-backed queries.
 * Every mutation bumps the version; useDbQuery re-runs on change.
 */
interface DbVersionState {
  version: number;
  bump: () => void;
}

export const useDbVersion = create<DbVersionState>((set) => ({
  version: 0,
  bump: () => set((s) => ({ version: s.version + 1 })),
}));

export function invalidateDb(): void {
  useDbVersion.getState().bump();
}
