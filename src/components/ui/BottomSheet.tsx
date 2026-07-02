import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/** Custom animated bottom sheet (replaces every system dialog per spec). */
export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    // Keep the modal mounted briefly so the exit animation can play.
    const timer = setTimeout(() => setMounted(false), 260);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!mounted) return null;

  return (
    <Modal transparent visible statusBarTranslucent onRequestClose={onClose} animationType="none">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          {visible ? (
            <Animated.View
              entering={FadeIn.duration(240).easing(Easing.out(Easing.quad))}
              exiting={FadeOut.duration(200).easing(Easing.in(Easing.quad))}
              style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: colors.overlay }}
            >
              <Pressable style={{ flex: 1 }} onPress={() => { Keyboard.dismiss(); onClose(); }} />
            </Animated.View>
          ) : null}
          {visible ? (
            <Animated.View
              entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))}
              exiting={SlideOutDown.duration(220).easing(Easing.in(Easing.cubic))}
              style={{
                backgroundColor: colors.background,
                borderTopLeftRadius: radii.sheet,
                borderTopRightRadius: radii.sheet,
                borderWidth: 1,
                borderColor: colors.borderStrong,
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: 20 + insets.bottom,
                maxHeight: '92%',
              }}
            >
              <View
                style={{
                  alignSelf: 'center',
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: colors.surfaceAlt,
                  marginBottom: 14,
                }}
              />
              {title ? (
                <AppText size={18} weight="800" style={{ marginBottom: 16 }}>
                  {title}
                </AppText>
              ) : null}
              {children}
            </Animated.View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
