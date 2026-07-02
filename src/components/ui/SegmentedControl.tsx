import React from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string; color?: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

/** Pill segmented control matching the design (dark track, colored active pill). */
export function SegmentedControl<T extends string>({ options, value, onChange, style }: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radii.md - 1,
          padding: 4,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              if (!active) {
                haptics.selection();
                onChange(opt.value);
              }
            }}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: radii.sm,
              alignItems: 'center',
              backgroundColor: active ? (opt.color ?? colors.blue) : 'transparent',
            }}
          >
            <AppText size={13} weight={active ? '700' : '600'} color={active ? '#FFFFFF' : colors.textSecondary}>
              {opt.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
