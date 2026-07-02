import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from '@/store/settings';
import { darkColors, lightColors, fontScaleBySetting, ThemeColors } from './tokens';

export interface Theme {
  colors: ThemeColors;
  isDark: boolean;
  /** Scales a base font size by the user's font-size setting. */
  fs: (size: number) => number;
}

const ThemeContext = createContext<Theme>({
  colors: darkColors,
  isDark: true,
  fs: (s) => s,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const mode = useSettings((s) => s.themeMode);
  const fontSize = useSettings((s) => s.fontSize);

  const isDark = mode === 'system' ? system !== 'light' : mode === 'dark';
  const value = useMemo<Theme>(() => {
    const scale = fontScaleBySetting[fontSize];
    return {
      colors: isDark ? darkColors : lightColors,
      isDark,
      fs: (size: number) => Math.round(size * scale * 10) / 10,
    };
  }, [isDark, fontSize]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
