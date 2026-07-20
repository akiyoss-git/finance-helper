import React, { useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { WeekdayPicker } from '@/components/ui/WeekdayPicker';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Icon } from '@/components/ui/Icon';
import { Pressable } from 'react-native';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useDbQuery } from '@/hooks/useDbQuery';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { rescheduleNotifications } from '@/services/notifications';
import { parseAmount } from '@/utils/money';
import { todayISO } from '@/utils/dates';
import { FREQUENCIES } from '@/constants';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { Frequency, RecurringListItem } from '@/types';

export function RecurringForm({ existing }: { existing?: RecurringListItem }) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const [templateType, setTemplateType] = useState<'income' | 'expense'>(existing?.templateType ?? 'expense');
  const [amountText, setAmountText] = useState(existing ? String(existing.amount / 100) : '');
  const [categoryId, setCategoryId] = useState<string | null>(existing?.categoryId ?? null);
  const [accountId, setAccountId] = useState<string | null>(existing?.accountId ?? null);
  const [frequency, setFrequency] = useState<Frequency>(existing?.frequency ?? 'monthly');
  const [weekdays, setWeekdays] = useState<number[]>(existing?.weekdays ?? []);
  const [nextRunDate, setNextRunDate] = useState(existing?.nextRunDate ?? todayISO());
  const [totalDebtText, setTotalDebtText] = useState(existing?.totalDebt ? String(existing.totalDebt / 100) : '');
  const [endDate, setEndDate] = useState<string>(existing?.endDate ?? '');
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: categories } = useDbQuery(() => categoriesRepo.list(templateType), [templateType]);
  const { data: accounts } = useDbQuery(() => accountsRepo.list(false));

  const category = categories?.find((c) => c.id === categoryId) ?? null;
  const account = accounts?.find((a) => a.id === accountId) ?? null;
  // Loan fields are available on every expense template (filling them puts
  // the payment into the dashboard's КРЕДИТЫ section).
  const showLoanFields = templateType === 'expense';

  React.useEffect(() => {
    if (!accountId && accounts && accounts.length > 0) setAccountId(accounts[0]?.id ?? null);
  }, [accounts, accountId]);

  React.useEffect(() => {
    if (category && category.type !== templateType) setCategoryId(null);
  }, [templateType, category]);

  const freqLabel: Record<Frequency, string> = {
    daily: t.recurring_daily,
    weekly: t.recurring_weekly,
    monthly: t.recurring_monthly,
    yearly: t.recurring_yearly,
  };

  const submit = async () => {
    const amount = parseAmount(amountText) ?? 0;
    if (amount <= 0) {
      haptics.error();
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
    const input = {
      templateType,
      amount,
      categoryId,
      accountId,
      frequency,
      nextRunDate,
      weekdays: frequency === 'weekly' && weekdays.length > 0 ? weekdays : null,
      totalDebt: showLoanFields ? (parseAmount(totalDebtText) ?? null) : null,
      endDate: showLoanFields ? (endDate || null) : null,
      comment: comment.trim() || null,
    };
    if (existing) {
      await recurringRepo.update(existing.id, input);
      if (existing.isActive !== isActive) await recurringRepo.setActive(existing.id, isActive);
    } else {
      await recurringRepo.create(input);
    }
    rescheduleNotifications().catch(() => undefined);
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={existing ? t.edit : t.recurring_new}
        right={
          existing ? (
            <Pressable
              onPress={() => setDeleteOpen(true)}
              style={{
                width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surface,
                borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon name="Trash2" size={17} color={colors.red} />
            </Pressable>
          ) : undefined
        }
      />

      <View style={{ gap: 18 }}>
        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
            {t.recurring_type}
          </AppText>
          <SegmentedControl<'expense' | 'income'>
            options={[
              { value: 'expense', label: t.tx_expense, color: colors.red },
              { value: 'income', label: t.tx_income, color: colors.green },
            ]}
            value={templateType}
            onChange={setTemplateType}
          />
        </View>

        <Input
          label={t.amount}
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          placeholder="0"
          style={{ fontSize: 22, fontFamily: 'Inter_800ExtraBold' }}
        />

        <SelectField
          label={t.category}
          valueLabel={category?.name ?? null}
          placeholder={t.tx_select_category}
          icon={category?.icon ?? 'Layers'}
          iconColor={category?.color ?? colors.textMuted}
          onPress={() => setCategoryOpen(true)}
        />

        <SelectField
          label={t.account}
          valueLabel={account?.name ?? null}
          placeholder={t.tx_select_account}
          icon={account?.icon ?? 'CreditCard'}
          iconColor={account?.color ?? colors.textMuted}
          onPress={() => setAccountOpen(true)}
        />

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
            {t.tx_frequency.toUpperCase()}
          </AppText>
          <SegmentedControl<Frequency>
            options={FREQUENCIES.map((f) => ({ value: f, label: freqLabel[f].slice(0, 6), color: colors.purple }))}
            value={frequency}
            onChange={setFrequency}
          />
        </View>

        {frequency === 'weekly' ? (
          <View>
            <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
              {t.recurring_weekdays.toUpperCase()}
            </AppText>
            <WeekdayPicker value={weekdays} onChange={setWeekdays} />
          </View>
        ) : null}

        <DateField
          label={existing ? t.recurring_next : t.recurring_start_date}
          value={nextRunDate}
          onChange={setNextRunDate}
          chips={false}
          accentColor={colors.purple}
        />

        {/* Loan tracking fields — available on any expense template */}
        {showLoanFields ? (
          <>
            <Input
              label={t.recurring_total_debt}
              value={totalDebtText}
              onChangeText={setTotalDebtText}
              keyboardType="numeric"
              placeholder="0"
              accentColor={colors.orange}
            />
            <DateField
              label={t.recurring_end_date}
              value={endDate}
              onChange={setEndDate}
              chips={false}
              clearable
              onClear={() => setEndDate('')}
              placeholder={t.goals_no_date}
              accentColor={colors.orange}
            />
          </>
        ) : null}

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

        {existing ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={isActive ? 'Play' : 'Pause'} size={17} color={isActive ? colors.green : colors.orange} />
              <AppText size={13} weight="600">{isActive ? t.recurring_active : t.recurring_paused}</AppText>
            </View>
            <Switch
              value={isActive}
              onValueChange={(v) => {
                haptics.selection();
                setIsActive(v);
              }}
              trackColor={{ false: colors.surfaceAlt, true: colors.green }}
              thumbColor="#FFFFFF"
            />
          </View>
        ) : null}

        <Button
          title={existing ? t.save : t.recurring_create}
          variant="purple"
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>

      <PickerSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title={t.tx_select_category}
        options={(categories ?? []).map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color }))}
        selectedId={categoryId}
        onSelect={setCategoryId}
      />
      <PickerSheet
        visible={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={t.tx_select_account}
        options={(accounts ?? []).map((a) => ({ id: a.id, label: a.name, icon: a.icon, color: a.color }))}
        selectedId={accountId}
        onSelect={setAccountId}
      />

      <ConfirmModal
        visible={deleteOpen}
        title={t.recurring_delete_q}
        message={t.recurring_delete_text}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          if (existing) {
            recurringRepo.delete(existing.id).then(() => {
              rescheduleNotifications().catch(() => undefined);
              haptics.success();
              showToast(t.deleted);
              router.back();
            });
          }
        }}
      />
    </Screen>
  );
}
