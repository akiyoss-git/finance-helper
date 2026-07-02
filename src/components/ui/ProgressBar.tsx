import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

export interface ProgressBarProps {
  /** 0..1 (values above 1 are clamped). */
  progress: number;
  color?: string;
  height?: number;
  /** Colorize automatically: green → orange → red as usage grows. */
  auto?: boolean;
}

export function progressColor(progress: number, colors: { green: string; orange: string; red: string }): string {
  if (progress >= 1) return colors.red;
  if (progress >= 0.75) return colors.orange;
  return colors.green;
}

/** Animated fill progress bar in the design's track style. */
export function ProgressBar({ progress, color, height = 8, auto = false }: ProgressBarProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(clamped, { duration: 600 });
  }, [clamped, width]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  const fill = auto ? progressColor(progress, colors) : (color ?? colors.blue);

  return (
    <View style={{ height, borderRadius: height * 0.7, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: height * 0.7, backgroundColor: fill }, fillStyle]} />
    </View>
  );
}
