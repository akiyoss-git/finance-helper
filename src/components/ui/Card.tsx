import React from 'react';
import { StyleProp, View, ViewProps, ViewStyle } from 'react-native';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface CardProps extends ViewProps {
  padding?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Card({ padding = 18, radius = radii.xl, style, children, ...rest }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius,
          borderWidth: 1,
          borderColor: colors.border,
          padding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
