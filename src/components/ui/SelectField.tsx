import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { Icon, IconBadge } from './Icon';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface SelectFieldProps {
  label?: string;
  valueLabel: string | null;
  placeholder: string;
  icon?: string | null;
  iconColor?: string;
  onPress: () => void;
  error?: string;
}

/** Design-styled tappable select row that opens a PickerSheet. */
export function SelectField({ label, valueLabel, placeholder, icon, iconColor, onPress, error }: SelectFieldProps) {
  const { colors } = useTheme();
  return (
    <View>
      {label ? (
        <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
          {label.toUpperCase()}
        </AppText>
      ) : null}
      <Pressable
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: error ? colors.red : colors.border,
          borderRadius: radii.md,
          paddingHorizontal: 14,
          paddingVertical: 11,
        }}
      >
        {icon ? <IconBadge name={icon} color={iconColor ?? colors.blue} box={30} size={16} radius={9} /> : null}
        <AppText size={13} weight="600" color={valueLabel ? colors.text : colors.textMuted} style={{ flex: 1 }} numberOfLines={1}>
          {valueLabel ?? placeholder}
        </AppText>
        <Icon name="ChevronDown" size={16} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <AppText size={12} weight="500" color={colors.red} style={{ marginTop: 6 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
