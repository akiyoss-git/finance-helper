import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { haptics } from '@/hooks/useHaptics';

const TAB_ICONS: Record<string, string> = {
  index: 'House',
  history: 'History',
  statistics: 'ChartPie',
  planning: 'Wallet',
  goals: 'Target',
  settings: 'Settings',
};

interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: { navigate: (name: string) => void };
}

function TabBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const labels: Record<string, string> = {
    index: t.tab_home,
    history: t.tab_history,
    statistics: t.tab_stats,
    planning: t.tab_planning,
    goals: t.tab_goals,
    settings: t.tab_settings,
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.background,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingBottom: insets.bottom + 6,
        paddingTop: 10,
        paddingHorizontal: 6,
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const icon = TAB_ICONS[route.name] ?? 'Ellipsis';
        return (
          <Pressable
            key={route.key}
            onPress={() => {
              if (!focused) {
                haptics.selection();
                navigation.navigate(route.name);
              }
            }}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            <Icon name={icon} size={22} color={focused ? colors.blue : colors.textMuted} strokeWidth={focused ? 2.3 : 2} />
            <AppText size={10} weight={focused ? '700' : '600'} color={focused ? colors.blue : colors.textMuted}>
              {labels[route.name] ?? route.name}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="statistics" />
      <Tabs.Screen name="planning" />
      <Tabs.Screen name="goals" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
