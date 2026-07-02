import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lang } from '@/utils/dates';
import type { FontSizeSetting } from '@/theme/tokens';

export type ThemeMode = 'dark' | 'light' | 'system';

interface SettingsState {
  themeMode: ThemeMode;
  language: Lang;
  currency: string;
  fontSize: FontSizeSetting;
  hasOnboarded: boolean;
  notifyPayments: boolean;
  notifyGoals: boolean;
  notifyBudget: boolean;
  hydrated: boolean;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'hydrated'>>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'dark',
      language: 'ru',
      currency: 'RUB',
      fontSize: 'M',
      hasOnboarded: false,
      notifyPayments: true,
      notifyGoals: true,
      notifyBudget: true,
      hydrated: false,
      set: (patch) => set(patch),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _set, hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => {
        useSettings.setState({ hydrated: true });
      },
    },
  ),
);
