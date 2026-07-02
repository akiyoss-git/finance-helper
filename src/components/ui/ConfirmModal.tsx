import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  icon?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Custom confirmation dialog (spec forbids Alert.alert). */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  icon,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { colors } = useTheme();
  if (!visible) return null;
  const accent = danger ? colors.red : colors.blue;

  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={onCancel}>
      <Animated.View
        entering={FadeIn.duration(220).easing(Easing.out(Easing.quad))}
        exiting={FadeOut.duration(180).easing(Easing.in(Easing.quad))}
        style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 32 }}
      >
        <Animated.View
          entering={ZoomIn.duration(240).easing(Easing.out(Easing.back(1.2)))}
          style={{
            width: '100%',
            backgroundColor: colors.surface,
            borderRadius: radii.xxl,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            padding: 24,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              backgroundColor: tint(accent),
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <Icon name={icon ?? (danger ? 'Trash2' : 'Info')} size={26} color={accent} />
          </View>
          <AppText size={17} weight="800" style={{ textAlign: 'center' }}>
            {title}
          </AppText>
          {message ? (
            <AppText size={13} weight="500" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: 8, lineHeight: 19 }}>
              {message}
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' }}>
            <Pressable
              onPress={onCancel}
              style={{
                flex: 1,
                padding: 14,
                borderRadius: radii.md,
                alignItems: 'center',
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <AppText size={14} weight="700">{cancelLabel}</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                haptics.medium();
                onConfirm();
              }}
              style={{
                flex: 1,
                padding: 14,
                borderRadius: radii.md,
                alignItems: 'center',
                backgroundColor: accent,
              }}
            >
              <AppText size={14} weight="700" color="#FFFFFF">{confirmLabel}</AppText>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
