import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/AppText';
import { IconBadge } from '@/components/ui/Icon';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { haptics } from '@/hooks/useHaptics';

export interface AddActionSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** Global FAB sheet: Доход / Расход / Перевод (spec §5). */
export function AddActionSheet({ visible, onClose }: AddActionSheetProps) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const go = (path: string) => {
    haptics.selection();
    onClose();
    setTimeout(() => router.push(path as never), 120);
  };

  const item = (icon: string, color: string, label: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.lg,
        padding: 15,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <IconBadge name={icon} color={color} box={44} size={21} />
      <AppText size={15} weight="700">{label}</AppText>
    </Pressable>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t.tx_new}>
      <View style={{ gap: 10 }}>
        {item('Plus', colors.green, t.tx_income, () => go('/transaction/add?type=income'))}
        {item('Minus', colors.red, t.tx_expense, () => go('/transaction/add?type=expense'))}
        {item('ArrowLeftRight', colors.blue, t.home_transfer, () => go('/account/transfer'))}
      </View>
    </BottomSheet>
  );
}
