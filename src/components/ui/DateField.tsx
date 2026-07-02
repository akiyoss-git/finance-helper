import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { addDaysISO, formatDateFull, parseISODate, toISODate, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';

export interface DateFieldProps {
  value: string;
  onChange: (iso: string) => void;
  /** Accent prominent block per spec 6.3.1 (transaction forms). */
  prominent?: boolean;
  label?: string;
  accentColor?: string;
  minimumDate?: Date;
  /** Show quick "Today / Yesterday" chips. */
  chips?: boolean;
  clearable?: boolean;
  onClear?: () => void;
  placeholder?: string;
}

/** Date field with a full-format button + quick chips + native calendar. */
export function DateField({
  value,
  onChange,
  prominent = false,
  label,
  accentColor,
  minimumDate,
  chips = prominent,
  clearable = false,
  onClear,
  placeholder,
}: DateFieldProps) {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const [pickerOpen, setPickerOpen] = useState(false);
  const accent = accentColor ?? colors.blue;
  const today = todayISO();
  const yesterday = addDaysISO(today, -1);

  const handlePicked = (event: DateTimePickerEvent, date?: Date) => {
    setPickerOpen(false);
    if (event.type === 'set' && date) {
      haptics.selection();
      onChange(toISODate(date));
    }
  };

  const chip = (iso: string, chipLabel: string) => {
    const active = value === iso;
    return (
      <Pressable
        key={iso}
        onPress={() => {
          haptics.selection();
          onChange(iso);
        }}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 9,
          borderRadius: radii.sm + 1,
          backgroundColor: active ? accent : colors.surface,
          borderWidth: 1,
          borderColor: active ? accent : colors.border,
        }}
      >
        <AppText size={12} weight="700" color={active ? '#FFFFFF' : colors.textSecondary}>
          {chipLabel}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View>
      {label ? (
        <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
          {label.toUpperCase()}
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Pressable
          onPress={() => setPickerOpen(true)}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: prominent ? tint(accent, 0.1) : colors.surface,
            borderWidth: prominent ? 1.5 : 1,
            borderColor: prominent ? tint(accent, 0.45) : colors.border,
            borderRadius: radii.md + (prominent ? 2 : 0),
            paddingHorizontal: 16,
            paddingVertical: prominent ? 15 : 13,
          }}
        >
          <Icon name="Calendar" size={prominent ? 19 : 16} color={accent} />
          <AppText
            size={prominent ? 16 : 14}
            weight={prominent ? '700' : '600'}
            color={value ? colors.text : colors.textMuted}
            style={{ flex: 1 }}
          >
            {value ? formatDateFull(value, lang) : (placeholder ?? '—')}
          </AppText>
          {clearable && value ? (
            <Pressable hitSlop={10} onPress={() => onClear?.()}>
              <Icon name="X" size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </Pressable>
        {chips ? (
          <>
            {chip(today, t.today)}
            {chip(yesterday, t.yesterday)}
          </>
        ) : null}
      </View>
      {pickerOpen ? (
        <DateTimePicker
          value={value ? parseISODate(value) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minimumDate}
          onChange={handlePicked}
        />
      ) : null}
    </View>
  );
}
