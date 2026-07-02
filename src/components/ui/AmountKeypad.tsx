import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface AmountKeypadProps {
  /** Raw typed string like "1240,5" (empty = 0). */
  value: string;
  onChange: (value: string) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'] as const;

/** Custom numeric keypad from the design's "Добавление операции" screen. */
export function AmountKeypad({ value, onChange }: AmountKeypadProps) {
  const { colors } = useTheme();

  const press = (key: string) => {
    haptics.light();
    if (key === '⌫') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === ',') {
      if (value.includes(',')) return;
      onChange(value === '' ? '0,' : `${value},`);
      return;
    }
    const [int = '', frac] = value.split(',');
    if (frac !== undefined) {
      if (frac.length >= 2) return;
      onChange(`${int},${frac}${key}`);
      return;
    }
    if (int.length >= 9) return;
    if (int === '0') {
      onChange(key);
      return;
    }
    onChange(value + key);
  };

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {KEYS.map((key) => (
        <Pressable
          key={key}
          onPress={() => press(key)}
          style={({ pressed }) => ({
            width: '33.33%',
            paddingVertical: 13,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 14,
            backgroundColor: pressed ? colors.surface : 'transparent',
          })}
        >
          {key === '⌫' ? (
            <Icon name="Delete" size={24} color={colors.textSecondary} />
          ) : (
            <AppText size={24} weight="600" color={key === ',' ? colors.textMuted : colors.text}>
              {key}
            </AppText>
          )}
        </Pressable>
      ))}
    </View>
  );
}
