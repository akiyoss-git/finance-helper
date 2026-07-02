import React from 'react';
import { View } from 'react-native';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface EmptyStateProps {
  icon: string;
  title: string;
  text?: string;
  color?: string;
}

export function EmptyState({ icon, title, text, color }: EmptyStateProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.blue;
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 24,
          backgroundColor: tint(accent, 0.12),
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
        }}
      >
        <Icon name={icon} size={32} color={accent} />
      </View>
      <AppText size={16} weight="700" style={{ textAlign: 'center' }}>{title}</AppText>
      {text ? (
        <AppText size={13} color={colors.textSecondary} style={{ textAlign: 'center', marginTop: 8, lineHeight: 19 }}>
          {text}
        </AppText>
      ) : null}
    </View>
  );
}
