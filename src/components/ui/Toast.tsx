import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useToast } from '@/store/toast';

/** Global toast host, rendered once in the root layout. */
export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { message, kind, seq, hide } = useToast();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, 2400);
    return () => clearTimeout(timer);
  }, [message, seq, hide]);

  if (!message) return null;
  const accent = kind === 'success' ? colors.green : kind === 'error' ? colors.red : colors.blue;
  const icon = kind === 'success' ? 'CircleCheck' : kind === 'error' ? 'TriangleAlert' : 'Info';

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: insets.top + 8, left: 20, right: 20, alignItems: 'center' }}>
      <Animated.View
        key={seq}
        entering={FadeInUp.duration(260).easing(Easing.out(Easing.cubic))}
        exiting={FadeOutUp.duration(200).easing(Easing.in(Easing.quad))}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.borderStrong,
          borderRadius: radii.md,
          paddingHorizontal: 16,
          paddingVertical: 12,
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
        }}
      >
        <Icon name={icon} size={18} color={accent} />
        <AppText size={13} weight="600">{message}</AppText>
      </Animated.View>
    </View>
  );
}
