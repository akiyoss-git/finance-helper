import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface ScreenHeaderProps {
  title: string;
  /** Shows a back chevron (stack screens). */
  back?: boolean;
  right?: React.ReactNode;
}

/** Design header: rounded back button + extra-bold title. */
export function ScreenHeader({ title, back = true, right }: ScreenHeaderProps) {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4, marginBottom: 16 }}>
      {back ? (
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: radii.sm + 2,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="ChevronLeft" size={20} color={colors.textSecondary} />
        </Pressable>
      ) : null}
      <AppText size={20} weight="800" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </AppText>
      {right}
    </View>
  );
}
