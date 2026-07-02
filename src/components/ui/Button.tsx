import React from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from './AppText';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { haptics } from '@/hooks/useHaptics';

export type ButtonVariant = 'blue' | 'purple' | 'red' | 'green' | 'ghost';

const GRADIENTS: Record<Exclude<ButtonVariant, 'ghost'>, [string, string]> = {
  blue: ['#3B82F6', '#2563EB'],
  purple: ['#8B5CF6', '#7C3AED'],
  red: ['#EF4444', '#DC2626'],
  green: ['#22C55E', '#16A34A'],
};

const SHADOWS: Record<Exclude<ButtonVariant, 'ghost'>, string> = {
  blue: 'rgba(59,130,246,0.5)',
  purple: 'rgba(139,92,246,0.5)',
  red: 'rgba(239,68,68,0.5)',
  green: 'rgba(34,197,94,0.5)',
};

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, variant = 'blue', disabled, style }: ButtonProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    haptics.light();
    onPress();
  };

  if (variant === 'ghost') {
    return (
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        style={({ pressed }) => [
          {
            borderRadius: radii.md + 2,
            padding: 16,
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
          },
          style,
        ]}
      >
        <AppText size={16} weight="700">{title}</AppText>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          borderRadius: radii.md + 2,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          shadowColor: SHADOWS[variant],
          shadowOpacity: 0.6,
          shadowRadius: 13,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={GRADIENTS[variant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radii.md + 2, padding: 16, alignItems: 'center' }}
      >
        <AppText size={16} weight="700" color="#FFFFFF">{title}</AppText>
      </LinearGradient>
    </Pressable>
  );
}
