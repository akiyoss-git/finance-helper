import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setSettings = useSettings((s) => s.set);
  const [step, setStep] = useState(0);

  const slides = [
    { icon: 'Wallet', color: colors.blue, title: t.onb_title1, text: t.onb_text1 },
    { icon: 'Target', color: colors.purple, title: t.onb_title2, text: t.onb_text2 },
    { icon: 'ShieldCheck', color: colors.green, title: t.onb_title3, text: t.onb_text3 },
  ];
  const slide = slides[step] ?? slides[0];
  if (!slide) return null;
  const last = step === slides.length - 1;

  const finish = () => {
    setSettings({ hasOnboarded: true });
    router.replace('/(tabs)' as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 }}>
        <Animated.View key={`icon-${step}`} entering={FadeInDown.duration(400)}>
          <LinearGradient
            colors={[tint(slide.color, 0.25), tint(slide.color, 0.05)]}
            style={{
              width: 140,
              height: 140,
              borderRadius: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: tint(slide.color, 0.35),
            }}
          >
            <Icon name={slide.icon} size={64} color={slide.color} strokeWidth={1.6} />
          </LinearGradient>
        </Animated.View>
        <Animated.View key={`text-${step}`} entering={FadeInUp.duration(400).delay(100)} style={{ alignItems: 'center' }}>
          <AppText size={26} weight="800" style={{ marginTop: 36, textAlign: 'center' }}>
            {slide.title}
          </AppText>
          <AppText size={15} color={colors.textSecondary} style={{ marginTop: 14, textAlign: 'center', lineHeight: 23 }}>
            {slide.text}
          </AppText>
        </Animated.View>
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === step ? 24 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === step ? colors.blue : colors.surfaceAlt,
              }}
            />
          ))}
        </View>
        <Button title={last ? t.onb_start : t.onb_next} onPress={() => (last ? finish() : setStep(step + 1))} />
        {!last ? (
          <Pressable onPress={finish} style={{ alignItems: 'center', marginTop: 16 }}>
            <AppText size={14} weight="600" color={colors.textMuted}>{t.onb_start}</AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
