import React from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export type FontWeight = '400' | '500' | '600' | '700' | '800';

const FONT_BY_WEIGHT: Record<FontWeight, string> = {
  '400': 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
  '800': 'Inter_800ExtraBold',
};

export interface AppTextProps extends TextProps {
  size?: number;
  weight?: FontWeight;
  color?: string;
  /** Tabular figures for monetary values. */
  mono?: boolean;
  style?: StyleProp<TextStyle>;
}

export function AppText({ size = 14, weight = '400', color, mono, style, children, ...rest }: AppTextProps) {
  const { colors, fs } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        {
          fontSize: fs(size),
          fontFamily: FONT_BY_WEIGHT[weight],
          color: color ?? colors.text,
        },
        mono ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
