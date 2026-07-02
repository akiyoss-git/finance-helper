import React from 'react';
import { StyleProp, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  accentColor?: string;
}

/** Text input in the design's dark-card style with an uppercase label. */
export function Input({ label, error, containerStyle, accentColor, style, ...rest }: InputProps) {
  const { colors, fs } = useTheme();
  const [focused, setFocused] = React.useState(false);
  const borderColor = error ? colors.red : focused ? (accentColor ?? colors.blue) : colors.border;

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
          {label.toUpperCase()}
        </AppText>
      ) : null}
      <TextInput
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        placeholderTextColor={colors.textMuted}
        style={[
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor,
            borderRadius: radii.md,
            paddingHorizontal: 16,
            paddingVertical: 13,
            color: colors.text,
            fontSize: fs(15),
            fontFamily: 'Inter_500Medium',
          },
          style,
        ]}
      />
      {error ? (
        <AppText size={12} weight="500" color={colors.red} style={{ marginTop: 6 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
