import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { haptics } from '@/hooks/useHaptics';

export interface WeekdayPickerProps {
  /** Selected JS getDay() values (0=Sun..6=Sat). */
  value: number[];
  onChange: (days: number[]) => void;
  color?: string;
}

/** Order of chips: Mon..Sun (RU convention), values stay in JS getDay() space. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Multi-select day-of-week chips for weekly recurring templates. */
export function WeekdayPicker({ value, onChange, color }: WeekdayPickerProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.purple;

  const toggle = (day: number) => {
    haptics.selection();
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day]);
  };

  const { t } = useT();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {ORDER.map((day) => {
        const active = value.includes(day);
        return (
          <Pressable
            key={day}
            onPress={() => toggle(day)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 10,
              alignItems: 'center',
              backgroundColor: active ? accent : colors.surface,
              borderWidth: 1,
              borderColor: active ? accent : colors.border,
            }}
          >
            <AppText size={12} weight="700" color={active ? '#FFFFFF' : colors.textSecondary}>
              {t.weekday_short[day] ?? ''}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
