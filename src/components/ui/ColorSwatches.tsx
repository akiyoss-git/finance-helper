import React from 'react';
import { Pressable, View } from 'react-native';
import { palette } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface ColorSwatchesProps {
  value: string;
  onChange: (color: string) => void;
}

/** Color picker row from the design's "Новый счёт" form. */
export function ColorSwatches({ value, onChange }: ColorSwatchesProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {palette.map((color) => {
        const active = color === value;
        return (
          <Pressable
            key={color}
            onPress={() => {
              haptics.selection();
              onChange(color);
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: color,
              borderWidth: active ? 3 : 0,
              borderColor: colors.background,
              shadowColor: active ? color : 'transparent',
              shadowOpacity: 0.8,
              shadowRadius: 6,
              elevation: active ? 4 : 0,
              transform: [{ scale: active ? 1.12 : 1 }],
            }}
          />
        );
      })}
    </View>
  );
}
