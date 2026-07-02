import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppText } from './AppText';
import { Icon, IconBadge } from './Icon';
import { BottomSheet } from './BottomSheet';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface PickerOption {
  id: string;
  label: string;
  sublabel?: string;
  icon?: string;
  color?: string;
  disabled?: boolean;
}

export interface PickerSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: PickerOption[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  /** Extra action row at the bottom (e.g. "+ Своя категория"). */
  footerLabel?: string;
  onFooterPress?: () => void;
}

/** Bottom-sheet select used for categories / accounts / currencies. */
export function PickerSheet({
  visible,
  onClose,
  title,
  options,
  selectedId,
  onSelect,
  footerLabel,
  onFooterPress,
}: PickerSheetProps) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 8, paddingBottom: 4 }}>
          {options.map((opt) => {
            const active = opt.id === selectedId;
            return (
              <Pressable
                key={opt.id}
                disabled={opt.disabled}
                onPress={() => {
                  haptics.selection();
                  onSelect(opt.id);
                  onClose();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: colors.surface,
                  borderWidth: active ? 1.5 : 1,
                  borderColor: active ? (opt.color ?? colors.blue) : colors.border,
                  borderRadius: radii.md + 1,
                  paddingHorizontal: 13,
                  paddingVertical: 11,
                  opacity: opt.disabled ? 0.4 : 1,
                }}
              >
                {opt.icon ? <IconBadge name={opt.icon} color={opt.color ?? colors.blue} box={36} size={17} radius={11} /> : null}
                <View style={{ flex: 1 }}>
                  <AppText size={14} weight="600">{opt.label}</AppText>
                  {opt.sublabel ? (
                    <AppText size={12} color={colors.textMuted} style={{ marginTop: 1 }}>
                      {opt.sublabel}
                    </AppText>
                  ) : null}
                </View>
                {active ? <Icon name="Check" size={18} color={opt.color ?? colors.blue} /> : null}
              </Pressable>
            );
          })}
          {footerLabel ? (
            <Pressable
              onPress={() => {
                onClose();
                onFooterPress?.();
              }}
              style={{
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: colors.borderStrong,
                borderRadius: radii.md + 1,
                padding: 14,
                alignItems: 'center',
              }}
            >
              <AppText size={13} weight="700" color={colors.blue}>{footerLabel}</AppText>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </BottomSheet>
  );
}
