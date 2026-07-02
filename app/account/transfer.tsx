import React, { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { DateField } from '@/components/ui/DateField';
import { Button } from '@/components/ui/Button';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useDbQuery } from '@/hooks/useDbQuery';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

export default function TransferScreen() {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; id?: string }>();

  const { data: accounts } = useDbQuery(() => accountsRepo.list(false));
  const { data: existing } = useDbQuery(
    () => (params.id ? transactionsRepo.getById(params.id) : Promise.resolve(null)),
    [params.id],
  );

  const [fromId, setFromId] = useState<string | null>(params.from ?? null);
  const [toId, setToId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayISO());
  const [comment, setComment] = useState('');
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);
  const [loadedExisting, setLoadedExisting] = useState(false);

  React.useEffect(() => {
    if (existing && !loadedExisting) {
      setLoadedExisting(true);
      setFromId(existing.accountId);
      setToId(existing.toAccountId);
      setAmountText(String(existing.amount / 100));
      setDate(existing.date);
      setComment(existing.comment ?? '');
    }
  }, [existing, loadedExisting]);

  React.useEffect(() => {
    if (!fromId && accounts && accounts.length > 0) setFromId(accounts[0]?.id ?? null);
  }, [accounts, fromId]);

  const from = accounts?.find((a) => a.id === fromId) ?? null;
  const to = accounts?.find((a) => a.id === toId) ?? null;

  // Same-currency accounts only (spec 6.11.4 MVP restriction).
  const toOptions = useMemo(
    () =>
      (accounts ?? []).map((a) => ({
        id: a.id,
        label: a.name,
        sublabel: a.id === fromId ? t.transfer_same_account : a.currency !== from?.currency ? t.transfer_same_currency : undefined,
        icon: a.icon,
        color: a.color,
        disabled: a.id === fromId || a.currency !== from?.currency,
      })),
    [accounts, fromId, from?.currency, t],
  );

  const submit = async () => {
    const amount = parseAmount(amountText) ?? 0;
    if (amount <= 0) {
      haptics.error();
      showToast(t.tx_amount_required, 'error');
      return;
    }
    if (!from || !to || from.id === to.id) {
      haptics.error();
      showToast(t.transfer_same_account, 'error');
      return;
    }
    // Balance guard (credit cards may go negative).
    const available = existing && existing.accountId === from.id ? from.balance + existing.amount : from.balance;
    if (from.type !== 'credit' && amount > available) {
      haptics.error();
      showToast(t.transfer_not_enough, 'error');
      return;
    }
    const input = {
      type: 'transfer' as const,
      amount,
      accountId: from.id,
      toAccountId: to.id,
      categoryId: null,
      date,
      comment: comment.trim() || null,
    };
    if (existing) {
      await transactionsRepo.update(existing.id, input);
    } else {
      await transactionsRepo.create(input);
    }
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader title={t.transfer_title} />

      {/* Prominent date block (spec 6.11.4 → 6.3.1 rule) */}
      <DateField value={date} onChange={setDate} prominent accentColor={colors.blue} />

      <View style={{ gap: 16, marginTop: 18 }}>
        <SelectField
          label={t.transfer_from}
          valueLabel={from ? `${from.name} · ${formatMoney(from.balance, currencySymbol(from.currency))}` : null}
          placeholder={t.tx_select_account}
          icon={from?.icon ?? 'CreditCard'}
          iconColor={from?.color}
          onPress={() => setFromOpen(true)}
        />
        <SelectField
          label={t.transfer_to}
          valueLabel={to ? to.name : null}
          placeholder={t.tx_select_account}
          icon={to?.icon ?? 'CreditCard'}
          iconColor={to?.color}
          onPress={() => setToOpen(true)}
        />

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
            {t.amount.toUpperCase()}
          </AppText>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
              paddingHorizontal: 16,
              paddingVertical: 14,
              color: colors.text,
              fontSize: 22,
              fontFamily: 'Inter_800ExtraBold',
            }}
          />
        </View>

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder={t.comment_optional}
          placeholderTextColor={colors.textMuted}
          maxLength={200}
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
          }}
        />

        <Button
          title={t.transfer_submit}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>

      <PickerSheet
        visible={fromOpen}
        onClose={() => setFromOpen(false)}
        title={t.transfer_from}
        options={(accounts ?? []).map((a) => ({
          id: a.id,
          label: a.name,
          sublabel: formatMoney(a.balance, currencySymbol(a.currency)),
          icon: a.icon,
          color: a.color,
        }))}
        selectedId={fromId}
        onSelect={(id) => {
          setFromId(id);
          if (id === toId) setToId(null);
        }}
      />
      <PickerSheet
        visible={toOpen}
        onClose={() => setToOpen(false)}
        title={t.transfer_to}
        options={toOptions}
        selectedId={toId}
        onSelect={setToId}
      />
    </Screen>
  );
}
