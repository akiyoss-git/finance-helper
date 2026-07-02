import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { debtsRepo } from '@/database/repositories/debtsRepo';
import { rescheduleNotifications } from '@/services/notifications';
import { parseAmount } from '@/utils/money';
import { parseISODate, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { Debt, DebtDirection } from '@/types';

export function DebtForm({ existing }: { existing?: Debt }) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const [direction, setDirection] = useState<DebtDirection>(existing?.direction ?? 'owed_to_me');
  const [counterparty, setCounterparty] = useState(existing?.counterparty ?? '');
  const [amountText, setAmountText] = useState(existing ? String(existing.amount / 100) : '');
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [dueDate, setDueDate] = useState<string>(existing?.dueDate ?? '');
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [amountError, setAmountError] = useState<string | undefined>();

  const nameSchema = z.string().trim().min(1, t.v_required).max(40, t.v_max_len(40));

  const submit = async () => {
    const parsedName = nameSchema.safeParse(counterparty);
    if (!parsedName.success) {
      haptics.error();
      setNameError(parsedName.error.issues[0]?.message);
      return;
    }
    const amount = parseAmount(amountText) ?? 0;
    if (amount <= 0) {
      haptics.error();
      setAmountError(t.v_positive);
      return;
    }
    if (dueDate && dueDate < date) {
      haptics.error();
      showToast(t.v_date_past, 'error');
      return;
    }
    const input = {
      direction,
      counterparty: parsedName.data,
      amount,
      date,
      dueDate: dueDate || null,
      comment: comment.trim() || null,
    };
    if (existing) {
      await debtsRepo.update(existing.id, input);
    } else {
      await debtsRepo.create(input);
    }
    rescheduleNotifications().catch(() => undefined);
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader title={existing ? t.edit : t.debts_new} />

      <View style={{ gap: 18 }}>
        <SegmentedControl<DebtDirection>
          options={[
            { value: 'owed_to_me', label: t.debts_owed_to_me, color: colors.green },
            { value: 'i_owe', label: t.debts_i_owe, color: colors.red },
          ]}
          value={direction}
          onChange={setDirection}
        />

        <Input
          label={t.debts_counterparty}
          value={counterparty}
          onChangeText={(v) => {
            setCounterparty(v);
            setNameError(undefined);
          }}
          error={nameError}
          maxLength={40}
          placeholder="—"
        />

        <Input
          label={t.amount}
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v);
            setAmountError(undefined);
          }}
          error={amountError}
          keyboardType="numeric"
          placeholder="0"
          style={{ fontSize: 22, fontFamily: 'Inter_800ExtraBold' }}
        />

        <DateField label={t.date} value={date} onChange={setDate} chips={false} />

        <DateField
          label={t.debts_due}
          value={dueDate}
          onChange={setDueDate}
          minimumDate={parseISODate(date)}
          chips={false}
          clearable
          onClear={() => setDueDate('')}
          placeholder={t.goals_no_date}
          accentColor={colors.orange}
        />

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder={t.comment_optional}
          placeholderTextColor={colors.textMuted}
          maxLength={200}
          multiline
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            color: colors.text,
            fontSize: 13,
            fontFamily: 'Inter_500Medium',
            minHeight: 64,
            textAlignVertical: 'top',
          }}
        />

        <Button
          title={existing ? t.save : t.debts_create}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>
    </Screen>
  );
}
