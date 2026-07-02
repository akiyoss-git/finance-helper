import React from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from './Icon';
import { haptics } from '@/hooks/useHaptics';

export interface FABProps {
  onPress: () => void;
  icon?: string;
  bottom?: number;
  colors?: [string, string];
  style?: StyleProp<ViewStyle>;
}

/** Floating action button (design: 58px, 19px radius, blue gradient, glow). */
export function FAB({ onPress, icon = 'Plus', bottom = 96, colors = ['#3B82F6', '#2563EB'], style }: FABProps) {
  return (
    <Pressable
      onPress={() => {
        haptics.medium();
        onPress();
      }}
      style={({ pressed }) => [
        {
          position: 'absolute',
          right: 20,
          bottom,
          shadowColor: colors[0],
          shadowOpacity: 0.6,
          shadowRadius: 15,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
        style,
      ]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 58, height: 58, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name={icon} size={26} color="#FFFFFF" strokeWidth={2.4} />
      </LinearGradient>
    </Pressable>
  );
}
