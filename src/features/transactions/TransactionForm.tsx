import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { DateField } from '@/components/ui/DateField';
import { WeekdayPicker } from '@/components/ui/WeekdayPicker';
import { AmountKeypad } from '@/components/ui/AmountKeypad';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { budgetsRepo } from '@/database/repositories/budgetsRepo';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { notifyBudgetExceeded, rescheduleNotifications } from '@/services/notifications';
import { formatMoney, formatTyping, parseAmount } from '@/utils/money';
import { CREDIT_CATEGORY_NAME, currencySymbol, FREQUENCIES } from '@/constants';
import { currentMonthKey, nextRunAfter, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { Frequency, TransactionListItem } from '@/types';

export interface TransactionFormProps {
  /** Existing transaction in edit mode. */
  existing?: TransactionListItem;
  initialType?: 'income' | 'expense';
  initialCategoryId?: string;
}

export function TransactionForm({ existing, initialType, initialCategoryId }: TransactionFormProps) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [type, setType] = useState<'income' | 'expense'>(
    existing && existing.type !== 'transfer' ? existing.type : (initialType ?? 'expense'),
  );
  const [raw, setRaw] = useState(existing ? String(existing.amount / 100).replace('.', ',') : '');
  const [categoryId, setCategoryId] = useState<string | null>(existing?.categoryId ?? initialCategoryId ?? null);
  const [accountId, setAccountId] = useState<string | null>(existing?.accountId ?? null);
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [amountError, setAmountError] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: categories } = useDbQuery(() => categoriesRepo.list(type), [type]);
  const { data: accounts } = useDbQuery(() => accountsRepo.list(false));

  const accent = type === 'expense' ? colors.red : colors.green;
  const category = categories?.find((c) => c.id === categoryId) ?? null;
  const account = useMemo(() => {
    if (accounts && accountId) return accounts.find((a) => a.id === accountId) ?? null;
    return null;
  }, [accounts, accountId]);

  // Default to the first account once loaded.
  React.useEffect(() => {
    if (!accountId && accounts && accounts.length > 0) setAccountId(accounts[0]?.id ?? null);
  }, [accounts, accountId]);

  // Reset category when it belongs to the other type.
  React.useEffect(() => {
    if (category && category.type !== type) setCategoryId(null);
  }, [type, category]);

  // Credit payments are always recurring (user rule): force the toggle on.
  const isCredit = category?.name === CREDIT_CATEGORY_NAME;
  React.useEffect(() => {
    if (isCredit && !existing) setRecurring(true);
  }, [isCredit, existing]);

  const submit = async () => {
    const amount = parseAmount(raw.replace(',', '.')) ?? 0;
    if (amount <= 0) {
      haptics.error();
      setAmountError(true);
      showToast(t.tx_amount_required, 'error');
      return;
    }
    if (!categoryId) {
      haptics.error();
      showToast(t.tx_select_category, 'error');
      return;
    }
    if (!accountId) {
      haptics.error();
      showToast(t.tx_select_account, 'error');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      if (existing) {
        await transactionsRepo.update(existing.id, {
          type,
          amount,
          accountId,
          categoryId,
          date,
          comment: comment.trim() || null,
        });
      } else {
        let recurringId: string | null = null;
        if (recurring) {
          const templateWeekdays = frequency === 'weekly' && weekdays.length > 0 ? weekdays : null;
          recurringId = await recurringRepo.create({
            templateType: type,
            amount,
            categoryId,
            accountId,
            frequency,
            nextRunDate: todayISO() === date ? nextRunAfter(date, frequency, templateWeekdays) : date,
            weekdays: templateWeekdays,
            comment: comment.trim() || null,
          });
          rescheduleNotifications().catch(() => undefined);
        }
        await transactionsRepo.create({
          type,
          amount,
          accountId,
          categoryId,
          date,
          comment: comment.trim() || null,
          recurringId,
        });
      }
      // Budget overrun notification (spec 6.14).
      if (type === 'expense') {
        const progress = await budgetsRepo.progress(currentMonthKey());
        const row = progress.find((p) => p.categoryId === categoryId);
        if (row && row.limitAmount > 0 && row.spent > row.limitAmount) {
          notifyBudgetExceeded(row.categoryName).catch(() => undefined);
        }
      }
      haptics.success();
      showToast(existing ? t.saved : t.tx_added);
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 8 }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="X" size={20} color={colors.textSecondary} />
          </Pressable>
          <AppText size={17} weight="700">{existing ? t.tx_edit : t.tx_new}</AppText>
          {existing ? (
            <Pressable
              onPress={() => setDeleteOpen(true)}
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="Trash2" size={18} color={colors.red} />
            </Pressable>
          ) : (
            <View style={{ width: 38 }} />
          )}
        </View>

        {/* Type segment */}
        <View style={{ marginTop: 16 }}>
          <SegmentedControl<'expense' | 'income'>
            options={[
              { value: 'expense', label: t.tx_expense, color: colors.red },
              { value: 'income', label: t.tx_income, color: colors.green },
            ]}
            value={type}
            onChange={setType}
          />
        </View>

        {/* Prominent date block (spec 6.3.1) */}
        <View style={{ marginTop: 16 }}>
          <DateField value={date} onChange={setDate} prominent accentColor={accent} />
        </View>

        {/* Amount */}
        <View style={{ alignItems: 'center', paddingVertical: 14 }}>
          <AppText size={12} weight="600" color={colors.textMuted}>
            {type === 'expense' ? t.tx_amount_expense : t.tx_amount_income}
          </AppText>
          <AppText
            size={46}
            weight="800"
            mono
            color={amountError && !raw ? colors.red : colors.text}
            style={{ marginTop: 4, letterSpacing: -0.5 }}
          >
            {formatTyping(raw)}
            <AppText size={28} weight="700" color={colors.textMuted}> {symbol}</AppText>
          </AppText>
        </View>

        {/* Category + account */}
        <View style={{ gap: 10 }}>
          <SelectField
            valueLabel={category?.name ?? null}
            placeholder={t.tx_select_category}
            icon={category?.icon ?? 'Layers'}
            iconColor={category?.color ?? colors.textMuted}
            onPress={() => setCategoryOpen(true)}
          />
          <SelectField
            valueLabel={account ? `${account.name} · ${formatMoney(account.balance, symbol)}` : null}
            placeholder={t.tx_select_account}
            icon={account?.icon ?? 'CreditCard'}
            iconColor={account?.color ?? colors.textMuted}
            onPress={() => setAccountOpen(true)}
          />
        </View>

        {/* Comment */}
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
            paddingVertical: 11,
            color: colors.text,
            fontSize: 13,
            fontFamily: 'Inter_500Medium',
            marginTop: 10,
          }}
        />

        {/* Recurring toggle (spec 6.9.1) — only when creating */}
        {!existing ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
              marginTop: 10,
              paddingHorizontal: 14,
              paddingVertical: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="Repeat" size={17} color={colors.purple} />
                <AppText size={13} weight="600">{t.tx_make_recurring}</AppText>
              </View>
              <Switch
                value={recurring}
                disabled={isCredit}
                onValueChange={(v) => {
                  haptics.selection();
                  setRecurring(v);
                }}
                trackColor={{ false: colors.surfaceAlt, true: colors.purple }}
                thumbColor="#FFFFFF"
              />
            </View>
            {isCredit ? (
              <AppText size={11} color={colors.textMuted} style={{ paddingBottom: 8, marginTop: -2 }}>
                {t.tx_credit_recurring_hint}
              </AppText>
            ) : null}
            {recurring ? (
              <View style={{ paddingBottom: 10, gap: 10 }}>
                <SegmentedControl<Frequency>
                  options={FREQUENCIES.map((f) => ({
                    value: f,
                    label: { daily: t.recurring_daily, weekly: t.recurring_weekly, monthly: t.recurring_monthly, yearly: t.recurring_yearly }[f].slice(0, 6),
                    color: colors.purple,
                  }))}
                  value={frequency}
                  onChange={setFrequency}
                />
                {frequency === 'weekly' ? <WeekdayPicker value={weekdays} onChange={setWeekdays} /> : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Keypad */}
        <View style={{ marginTop: 8 }}>
          <AmountKeypad
            value={raw}
            onChange={(v) => {
              setAmountError(false);
              setRaw(v);
            }}
          />
        </View>

        <Button
          title={existing ? t.save : type === 'expense' ? t.tx_add_expense : t.tx_add_income}
          variant={type === 'expense' ? 'red' : 'green'}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
          style={{ marginTop: 6 }}
        />
      </ScrollView>

      <PickerSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title={t.tx_select_category}
        options={(categories ?? []).map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color }))}
        selectedId={categoryId}
        onSelect={setCategoryId}
        footerLabel={t.categories_own}
        onFooterPress={() => router.push(`/category/add?type=${type}` as never)}
      />
      <PickerSheet
        visible={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={t.tx_select_account}
        options={(accounts ?? []).map((a) => ({
          id: a.id,
          label: a.name,
          sublabel: formatMoney(a.balance, currencySymbol(a.currency)),
          icon: a.icon,
          color: a.color,
        }))}
        selectedId={accountId}
        onSelect={setAccountId}
      />

      <ConfirmModal
        visible={deleteOpen}
        title={t.history_delete_q}
        message={t.history_delete_text}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          if (existing) {
            transactionsRepo.delete(existing.id).then(() => {
              haptics.success();
              showToast(t.deleted);
              router.back();
            });
          }
        }}
      />
    </View>
  );
}
