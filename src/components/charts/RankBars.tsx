import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useTheme } from '@/theme/ThemeProvider';

export interface RankBarItem {
  label: string;
  valueLabel: string;
  /** 0..1 relative to the max item. */
  fraction: number;
  color: string;
}

/** Ranked horizontal bars ("Самые дорогие категории"). */
export function RankBars({ items }: { items: RankBarItem[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 14 }}>
      {items.map((item, i) => (
        <View key={i}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <AppText size={13} weight="500" color={colors.text}>{item.label}</AppText>
            <AppText size={13} weight="700" mono>{item.valueLabel}</AppText>
          </View>
          <ProgressBar progress={item.fraction} color={item.color} height={7} />
        </View>
      ))}
    </View>
  );
}
