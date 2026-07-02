import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProgressBar, progressColor } from '@/components/ui/ProgressBar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { budgetsRepo } from '@/database/repositories/budgetsRepo';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { currentMonthKey, formatMonthKey } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

export default function PlanningScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const month = currentMonthKey();

  const [incomeSheetOpen, setIncomeSheetOpen] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');

  const { data } = useDbQuery(async () => {
    const [budget, progress, totals] = await Promise.all([
      budgetsRepo.get(month),
      budgetsRepo.progress(month),
      transactionsRepo.monthTotals(month),
    ]);
    return { budget, progress, totals };
  }, [month]);

  const plannedIncome = data?.budget?.plannedIncome ?? 0;
  const totalLimit = data?.progress.reduce((s, p) => s + p.limitAmount, 0) ?? 0;
  const distributedPercent = plannedIncome > 0 ? Math.round((totalLimit / plannedIncome) * 100) : 0;
  const free = Math.max(0, plannedIncome - totalLimit);

  const linkCard = (icon: string, color: string, label: string, path: string) => (
    <Pressable key={label} onPress={() => router.push(path as never)}>
      <Card padding={15} radius={radii.lg} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <IconBadge name={icon} color={color} box={44} size={21} />
        <AppText size={15} weight="600" style={{ flex: 1 }}>{label}</AppText>
        <Icon name="ChevronRight" size={18} color={colors.textFaint} />
      </Card>
    </Pressable>
  );

  return (
    <Screen bottomInset={40}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
        <AppText size={24} weight="800">{t.planning_title}</AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 11,
          }}
        >
          <AppText size={13} weight="600">{formatMonthKey(month, lang, true)}</AppText>
        </View>
      </View>

      {/* Expected income card */}
      <Pressable
        onPress={() => {
          setIncomeInput(plannedIncome > 0 ? String(plannedIncome / 100) : '');
          setIncomeSheetOpen(true);
        }}
        style={{ marginTop: 16 }}
      >
        <LinearGradient
          colors={['#14311f', colors.surface]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: radii.xl, padding: 20, borderWidth: 1, borderColor: 'rgba(34,197,94,0.2)' }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText size={13} weight="500" color={colors.textSecondary}>{t.planning_expected_income}</AppText>
            <Icon name="Pencil" size={18} color={colors.textMuted} />
          </View>
          <AppText size={30} weight="800" mono style={{ marginTop: 6 }} color="#FFFFFF">
            {formatMoney(plannedIncome, symbol)}
          </AppText>
          <AppText size={12} weight="600" color={colors.greenLight} style={{ marginTop: 8 }}>
            {t.planning_distributed(distributedPercent, formatMoney(free, symbol))}
          </AppText>
          <View style={{ marginTop: 10 }}>
            <ProgressBar progress={plannedIncome > 0 ? totalLimit / plannedIncome : 0} color={colors.green} height={8} />
          </View>
          {/* Actual vs planned income */}
          {plannedIncome > 0 ? (
            <>
              <AppText size={12} weight="600" color={colors.blueLight} style={{ marginTop: 12 }}>
                {t.planning_actual_income(
                  formatMoney(data?.totals.income ?? 0, symbol),
                  Math.round(((data?.totals.income ?? 0) / plannedIncome) * 100),
                )}
              </AppText>
              <View style={{ marginTop: 8 }}>
                <ProgressBar
                  progress={(data?.totals.income ?? 0) / plannedIncome}
                  color={colors.blue}
                  height={8}
                />
              </View>
            </>
          ) : null}
        </LinearGradient>
      </Pressable>

      {/* Limits: view + configure */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 4 }}>
        <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
          {t.planning_limits}
        </AppText>
        <Pressable onPress={() => router.push('/budget/limits' as never)}>
          <AppText size={13} weight="600" color={colors.blue}>{t.planning_setup_limits}</AppText>
        </Pressable>
      </View>

      {!data ? (
        <View style={{ marginTop: 12, gap: 14 }}>
          <Skeleton height={48} radius={14} />
          <Skeleton height={48} radius={14} />
          <Skeleton height={48} radius={14} />
        </View>
      ) : data.progress.length === 0 ? (
        <Pressable onPress={() => router.push('/budget/limits' as never)}>
          <View
            style={{
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.borderStrong,
              borderRadius: radii.lg,
              padding: 20,
              alignItems: 'center',
              marginTop: 12,
            }}
          >
            <AppText size={13} weight="600" color={colors.textSecondary}>{t.planning_no_limits}</AppText>
            <AppText size={13} weight="700" color={colors.blue} style={{ marginTop: 6 }}>
              {t.planning_setup_limits}
            </AppText>
          </View>
        </Pressable>
      ) : (
        <View style={{ gap: 18, marginTop: 14 }}>
          {data.progress.map((item) => {
            const ratio = item.limitAmount > 0 ? item.spent / item.limitAmount : 0;
            const over = item.spent > item.limitAmount;
            return (
              <View key={item.categoryId}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <IconBadge name={item.categoryIcon} color={item.categoryColor} box={32} size={17} radius={10} />
                  <AppText size={14} weight="600" style={{ flex: 1 }}>{item.categoryName}</AppText>
                  <AppText size={12} weight={over ? '700' : '600'} color={over ? colors.redLight : colors.textSecondary} mono>
                    {formatMoney(item.spent, symbol, { bare: true })} / {formatMoney(item.limitAmount, symbol, { bare: true })}
                  </AppText>
                </View>
                <ProgressBar progress={ratio} color={progressColor(ratio, colors)} height={8} />
              </View>
            );
          })}
        </View>
      )}

      {/* Planning hub links (spec 6.6 — the single entry point for these three) */}
      <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginTop: 26, marginBottom: 12 }}>
        {t.planning_sections}
      </AppText>
      <View style={{ gap: 10 }}>
        {linkCard('ShoppingBag', colors.blue, t.planning_purchases, '/purchase')}
        {linkCard('HandCoins', colors.orange, t.planning_debts, '/debt')}
        {linkCard('Repeat', colors.purple, t.planning_recurring, '/recurring')}
      </View>

      {/* Expected income sheet */}
      <BottomSheet visible={incomeSheetOpen} onClose={() => setIncomeSheetOpen(false)} title={t.planning_income_sheet_title}>
        <View style={{ gap: 16 }}>
          <Input
            value={incomeInput}
            onChangeText={setIncomeInput}
            keyboardType="numeric"
            placeholder="0"
            autoFocus
            style={{ fontSize: 22, fontFamily: 'Inter_700Bold' }}
          />
          <Button
            title={t.save}
            variant="green"
            onPress={() => {
              const parsed = parseAmount(incomeInput) ?? 0;
              budgetsRepo.setPlannedIncome(month, parsed).then(() => {
                haptics.success();
                showToast(t.saved);
              });
              setIncomeSheetOpen(false);
            }}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}
