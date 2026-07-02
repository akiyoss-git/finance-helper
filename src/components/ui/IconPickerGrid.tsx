import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from './Icon';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface IconPickerGridProps {
  choices: string[];
  value: string;
  onChange: (icon: string) => void;
  color: string;
}

export function IconPickerGrid({ choices, value, onChange, color }: IconPickerGridProps) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {choices.map((icon) => {
        const active = icon === value;
        return (
          <Pressable
            key={icon}
            onPress={() => {
              haptics.selection();
              onChange(icon);
            }}
            style={{
              width: 48,
              height: 48,
              borderRadius: radii.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? tint(color, 0.18) : colors.surface,
              borderWidth: active ? 1.5 : 1,
              borderColor: active ? color : colors.border,
            }}
          >
            <Icon name={icon} size={21} color={active ? color : colors.textSecondary} />
          </Pressable>
        );
      })}
    </View>
  );
}
