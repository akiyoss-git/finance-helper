import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { ToastHost } from '@/components/ui/Toast';
import { useSettings } from '@/store/settings';
import { getDb } from '@/database/client';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { rescheduleNotifications } from '@/services/notifications';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator({ ready }: { ready: boolean }) {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const hasOnboarded = useSettings((s) => s.hasOnboarded);
  const hydrated = useSettings((s) => s.hydrated);

  useEffect(() => {
    if (ready && hydrated) {
      if (!hasOnboarded) router.replace('/onboarding');
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready, hydrated, hasOnboarded, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {ready && hydrated ? (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="transaction/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="goal/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="purchase/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="debt/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="account/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="account/transfer" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="category/add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="recurring/add" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      ) : null}
      <ToastHost />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await getDb();
        await recurringRepo.runDue();
      } catch (err) {
        console.error('[db init]', err);
      }
      if (!cancelled) setDbReady(true);
      rescheduleNotifications().catch(() => undefined);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootNavigator ready={fontsLoaded && dbReady} />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
