export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textFaint: string;
  green: string;
  greenLight: string;
  red: string;
  redLight: string;
  blue: string;
  blueLight: string;
  orange: string;
  purple: string;
  purpleLight: string;
  pink: string;
  indigo: string;
  rose: string;
  teal: string;
  white: string;
  overlay: string;
}

export const darkColors: ThemeColors = {
  background: '#0D0F14',
  surface: '#181C24',
  surfaceAlt: '#23272F',
  border: 'rgba(255,255,255,0.06)',
  borderStrong: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  textFaint: '#4B5563',
  green: '#22C55E',
  greenLight: '#4ADE80',
  red: '#EF4444',
  redLight: '#F87171',
  blue: '#3B82F6',
  blueLight: '#60A5FA',
  orange: '#F59E0B',
  purple: '#8B5CF6',
  purpleLight: '#A78BFA',
  pink: '#EC4899',
  indigo: '#818CF8',
  rose: '#F43F5E',
  teal: '#14B8A6',
  white: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.6)',
};

export const lightColors: ThemeColors = {
  background: '#F3F4F8',
  surface: '#FFFFFF',
  surfaceAlt: '#E8EAF0',
  border: 'rgba(13,15,20,0.07)',
  borderStrong: 'rgba(13,15,20,0.14)',
  text: '#0D0F14',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  green: '#16A34A',
  greenLight: '#22C55E',
  red: '#DC2626',
  redLight: '#EF4444',
  blue: '#2563EB',
  blueLight: '#3B82F6',
  orange: '#D97706',
  purple: '#7C3AED',
  purpleLight: '#8B5CF6',
  pink: '#DB2777',
  indigo: '#6366F1',
  rose: '#E11D48',
  teal: '#0D9488',
  white: '#FFFFFF',
  overlay: 'rgba(15,18,25,0.45)',
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 26,
  sheet: 28,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

/** Preset palette for accounts / categories / goals. */
export const palette = [
  '#3B82F6',
  '#22C55E',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#14B8A6',
  '#EF4444',
  '#818CF8',
  '#F43F5E',
  '#A3E635',
  '#06B6D4',
  '#F97316',
] as const;

/** Card gradient presets keyed by base color (banking-card style). */
export const cardGradients: Record<string, [string, string]> = {
  '#3B82F6': ['#1E3A8A', '#111827'],
  '#22C55E': ['#14532D', '#111827'],
  '#8B5CF6': ['#4C1D95', '#111827'],
  '#F59E0B': ['#78350F', '#111827'],
  '#EC4899': ['#831843', '#111827'],
  '#14B8A6': ['#134E4A', '#111827'],
  '#EF4444': ['#7F1D1D', '#111827'],
  '#818CF8': ['#312E81', '#111827'],
  '#F43F5E': ['#881337', '#111827'],
  '#A3E635': ['#365314', '#111827'],
  '#06B6D4': ['#164E63', '#111827'],
  '#F97316': ['#7C2D12', '#111827'],
};

export function gradientFor(color: string): [string, string] {
  return cardGradients[color] ?? ['#1E3A8A', '#111827'];
}

/** rgba tint from a hex color, used for icon badges (design: 15% tint). */
export function tint(hex: string, alpha = 0.15): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export type FontSizeSetting = 'S' | 'M' | 'L' | 'XL';

export const fontScaleBySetting: Record<FontSizeSetting, number> = {
  S: 0.92,
  M: 1,
  L: 1.08,
  XL: 1.18,
};
