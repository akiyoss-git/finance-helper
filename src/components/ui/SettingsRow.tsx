import React from 'react';
import { Pressable, Switch, View } from 'react-native';
import { AppText } from './AppText';
import { Icon, IconBadge } from './Icon';
import { useTheme } from '@/theme/ThemeProvider';

export interface SettingsRowProps {
  icon: string;
  iconColor: string;
  label: string;
  value?: string;
  onPress?: () => void;
  switchValue?: boolean;
  onSwitch?: (value: boolean) => void;
  danger?: boolean;
  last?: boolean;
}

/** Row inside a settings group card (design 1f). */
export function SettingsRow({ icon, iconColor, label, value, onPress, switchValue, onSwitch, danger, last }: SettingsRowProps) {
  const { colors } = useTheme();
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingHorizontal: 16,
        paddingVertical: 13,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
      }}
    >
      <IconBadge name={icon} color={iconColor} box={34} size={17} radius={10} />
      <AppText size={14} weight="500" color={danger ? colors.red : colors.text} style={{ flex: 1 }}>
        {label}
      </AppText>
      {value ? (
        <AppText size={13} color={colors.textMuted}>{value}</AppText>
      ) : null}
      {onSwitch !== undefined ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitch}
          trackColor={{ false: colors.surfaceAlt, true: colors.blue }}
          thumbColor="#FFFFFF"
        />
      ) : onPress ? (
        <Icon name="ChevronRight" size={18} color={colors.textFaint} />
      ) : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {content}
    </Pressable>
  );
}

export function SettingsGroup({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <AppText size={12} weight="700" color={colors.textMuted} style={{ letterSpacing: 0.8, marginTop: 20, marginBottom: 10, marginHorizontal: 4 }}>
      {children.toUpperCase()}
    </AppText>
  );
}
