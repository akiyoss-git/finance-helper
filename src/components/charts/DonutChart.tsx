import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export interface DonutSegment {
  value: number;
  color: string;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerTop?: string;
  centerValue?: string;
  centerBottom?: string;
}

/** Category donut from the dashboard design (segmented ring + center total). */
export function DonutChart({ segments, size = 132, strokeWidth = 12, centerTop, centerValue, centerBottom }: DonutChartProps) {
  const { colors } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  let offset = 0;
  const arcs = total > 0
    ? segments.map((seg, i) => {
        const frac = seg.value / total;
        const dash = Math.max(0, frac * circumference - 2);
        const arc = (
          <Circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${circumference}`}
            strokeDashoffset={-offset}
            fill="none"
          />
        );
        offset += frac * circumference;
        return arc;
      })
    : null;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.surfaceAlt} strokeWidth={strokeWidth} fill="none" />
        <G transform={`rotate(-90 ${size / 2} ${size / 2})`}>{arcs}</G>
      </Svg>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
        {centerTop ? <AppText size={10} weight="600" color={colors.textMuted}>{centerTop}</AppText> : null}
        {centerValue ? <AppText size={15} weight="800" mono>{centerValue}</AppText> : null}
        {centerBottom ? <AppText size={10} color={colors.textMuted}>{centerBottom}</AppText> : null}
      </View>
    </View>
  );
}
