import React from 'react';
import { RefreshControl, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

export interface ScreenProps {
  children: React.ReactNode;
  /** Extra bottom padding for tab bar / FAB clearance. */
  bottomInset?: number;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Screen container: safe area, background, standard 20px horizontal padding. */
export function Screen({ children, bottomInset = 24, scroll = true, refreshing, onRefresh, style }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  if (!scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }, style]}>
        {children}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={[
          { paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: bottomInset + insets.bottom },
          style,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing ?? false} onRefresh={onRefresh} tintColor={colors.textSecondary} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </View>
  );
}
