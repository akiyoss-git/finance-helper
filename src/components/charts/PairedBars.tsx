import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export interface PairedBarGroup {
  label: string;
  a: number;
  b: number;
}

export interface PairedBarsProps {
  groups: PairedBarGroup[];
  colorA?: string;
  colorB?: string;
  height?: number;
  barWidth?: number;
}

/** Green/red paired bar chart (weekly dynamics, period comparison). */
export function PairedBars({ groups, colorA, colorB, height = 88, barWidth = 13 }: PairedBarsProps) {
  const { colors } = useTheme();
  const max = Math.max(1, ...groups.flatMap((g) => [g.a, g.b]));
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10 }}>
      {groups.map((group, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height }}>
            <View
              style={{
                width: barWidth,
                height: Math.max(3, (group.a / max) * height),
                backgroundColor: colorA ?? colors.green,
                borderTopLeftRadius: 5,
                borderTopRightRadius: 5,
              }}
            />
            <View
              style={{
                width: barWidth,
                height: Math.max(3, (group.b / max) * height),
                backgroundColor: colorB ?? colors.red,
                borderTopLeftRadius: 5,
                borderTopRightRadius: 5,
              }}
            />
          </View>
          <AppText size={10} weight="600" color={colors.textMuted}>{group.label}</AppText>
        </View>
      ))}
    </View>
  );
}
