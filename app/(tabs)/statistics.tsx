import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { AreaChart } from '@/components/charts/AreaChart';
import { RankBars } from '@/components/charts/RankBars';
import { PairedBars } from '@/components/charts/PairedBars';
import { DonutChart } from '@/components/charts/DonutChart';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { formatAmount, formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import {
  addDaysISO,
  currentMonthKey,
  daysBetween,
  formatMonthKey,
  monthName,
  monthRange,
  shiftMonthKey,
  todayISO,
} from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';

type Period = 'week' | 'month' | 'year';

function rangeFor(period: Period, monthKey: string): { from: string; to: string } {
  const today = todayISO();
  if (period === 'week') return { from: addDaysISO(today, -6), to: today };
  if (period === 'month') return monthRange(monthKey);
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

async function loadStats(period: Period, monthKey: string) {
  const { from, to } = rangeFor(period, monthKey);
  const compareMonth = period === 'month' ? monthKey : currentMonthKey();
  const prevMonth = shiftMonthKey(compareMonth, -1);
  const [totals, daily, monthly, breakdown, incomeBreakdown, top, avgCheck, compareTotals, prevTotals] =
    await Promise.all([
      transactionsRepo.totals(from, to),
      transactionsRepo.dailyExpenses(from, to),
      transactionsRepo.monthlyDynamics(Number(todayISO().slice(0, 4))),
      transactionsRepo.categoryBreakdown(from, to, 'expense'),
      transactionsRepo.categoryBreakdown(from, to, 'income'),
      transactionsRepo.topExpenses(from, to, 5),
      transactionsRepo.averageCheck(from, to),
      transactionsRepo.monthTotals(compareMonth),
      transactionsRepo.monthTotals(prevMonth),
    ]);
  return {
    from, to, totals, daily, monthly, breakdown, incomeBreakdown, top, avgCheck,
    compareMonth, compareTotals, prevMonth, prevTotals,
  };
}

export default function StatisticsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const [period, setPeriod] = useState<Period>('month');
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const { data, loading } = useDbQuery(() => loadStats(period, monthKey), [period, monthKey]);

  const days = data ? Math.max(1, daysBetween(data.from, data.to) + 1) : 1;
  const isCurrentMonth = monthKey === currentMonthKey();

  const shiftMonth = (delta: number) => {
    haptics.selection();
    setMonthKey((k) => {
      const next = shiftMonthKey(k, delta);
      return next > currentMonthKey() ? k : next;
    });
  };

  return (
    <Screen bottomInset={40}>
      <AppText size={24} weight="800" style={{ paddingTop: 4 }}>{t.stats_title}</AppText>

      <View style={{ marginTop: 16 }}>
        <SegmentedControl<Period>
          options={[
            { value: 'week', label: t.stats_week },
            { value: 'month', label: t.stats_month },
            { value: 'year', label: t.stats_year },
          ]}
          value={period}
          onChange={setPeriod}
        />
      </View>

      {/* Month navigation (period = month) */}
      {period === 'month' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            style={{
              width: 36, height: 36, borderRadius: 12, backgroundColor: colors.surface,
              borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Icon name="ChevronLeft" size={18} color={colors.textSecondary} />
          </Pressable>
          <AppText size={15} weight="700">{formatMonthKey(monthKey, lang, true)}</AppText>
          <Pressable
            onPress={() => shiftMonth(1)}
            disabled={isCurrentMonth}
            style={{
              width: 36, height: 36, borderRadius: 12, backgroundColor: colors.surface,
              borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
              opacity: isCurrentMonth ? 0.35 : 1,
            }}
          >
            <Icon name="ChevronRight" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      {loading || !data ? (
        <View style={{ marginTop: 16, gap: 16 }}>
          <Skeleton height={80} radius={18} />
          <Skeleton height={190} radius={22} />
          <Skeleton height={190} radius={22} />
        </View>
      ) : data.totals.income === 0 && data.totals.expense === 0 ? (
        <EmptyState icon="ChartPie" title={t.stats_empty} />
      ) : (
        <>
          {/* Summary cards */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            {([
              [t.stats_incomes, data.totals.income, colors.greenLight],
              [t.stats_expenses, data.totals.expense, colors.redLight],
              [t.stats_balance, data.totals.income - data.totals.expense, colors.blueLight],
            ] as const).map(([label, value, color]) => (
              <Card key={label} padding={14} radius={18} style={{ flex: 1 }}>
                <AppText size={11} weight="600" color={colors.textMuted}>{label}</AppText>
                <AppText size={15} weight="800" color={color} mono style={{ marginTop: 5 }} numberOfLines={1}>
                  {label === t.stats_balance
                    ? formatMoney(value, symbol, { explicitPlus: true, bare: true })
                    : formatAmount(value)}
                </AppText>
              </Card>
            ))}
          </View>

          {/* Averages */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Card padding={14} radius={18} style={{ flex: 1 }}>
              <AppText size={11} weight="600" color={colors.textMuted}>
                {t.stats_avg_expense} · {t.stats_per_day_label}
              </AppText>
              <AppText size={15} weight="800" mono style={{ marginTop: 5 }}>
                {formatMoney(Math.round(data.totals.expense / days), symbol)}
              </AppText>
            </Card>
            <Card padding={14} radius={18} style={{ flex: 1 }}>
              <AppText size={11} weight="600" color={colors.textMuted}>
                {t.stats_avg_income} · {t.stats_per_day_label}
              </AppText>
              <AppText size={15} weight="800" mono style={{ marginTop: 5 }}>
                {formatMoney(Math.round(data.totals.income / days), symbol)}
              </AppText>
            </Card>
          </View>

          {/* Daily/monthly expenses line */}
          <Card style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
              <AppText size={15} weight="700">
                {period === 'year' ? t.stats_expenses_monthly : t.stats_expenses_daily}
              </AppText>
              <AppText size={12} weight="600" color={colors.textMuted}>{t.stats_per_day}</AppText>
            </View>
            {period === 'year' ? (
              <AreaChart
                values={Array.from({ length: 12 }, (_, i) => {
                  const key = `${todayISO().slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
                  return data.monthly.find((m) => m.month === key)?.expense ?? 0;
                })}
                labels={['1', '3', '6', '9', '12']}
              />
            ) : (
              <AreaChart
                values={Array.from({ length: days }, (_, i) => {
                  const date = addDaysISO(data.from, i);
                  return data.daily.find((d) => d.date === date)?.total ?? 0;
                })}
                labels={
                  period === 'week'
                    ? Array.from({ length: 7 }, (_, i) => addDaysISO(data.from, i).slice(8))
                    : ['1', '8', '15', '22', String(days)]
                }
              />
            )}
          </Card>

          {/* Category totals: income + expense (monthly / yearly summaries) */}
          <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginTop: 22, marginBottom: 2 }}>
            {t.stats_category_totals}
          </AppText>

          {data.incomeBreakdown.length > 0 ? (
            <Card style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
                <AppText size={15} weight="700">{t.stats_income_by_category}</AppText>
                <AppText size={13} weight="700" color={colors.greenLight} mono>
                  {formatMoney(data.totals.income, symbol, { explicitPlus: true })}
                </AppText>
              </View>
              <RankBars
                items={data.incomeBreakdown.map((cat) => ({
                  label: cat.name,
                  valueLabel: formatMoney(cat.total, symbol),
                  fraction: cat.total / (data.incomeBreakdown[0]?.total ?? 1),
                  color: cat.color,
                }))}
              />
            </Card>
          ) : null}

          {data.breakdown.length > 0 ? (
            <Card style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
                <AppText size={15} weight="700">{t.stats_expense_by_category}</AppText>
                <AppText size={13} weight="700" color={colors.redLight} mono>
                  {formatMoney(-data.totals.expense, symbol)}
                </AppText>
              </View>
              <RankBars
                items={data.breakdown.map((cat) => ({
                  label: cat.name,
                  valueLabel: formatMoney(cat.total, symbol),
                  fraction: cat.total / (data.breakdown[0]?.total ?? 1),
                  color: cat.color,
                }))}
              />
            </Card>
          ) : null}

          {/* Category donut */}
          {data.breakdown.length > 0 ? (
            <Card style={{ marginTop: 16 }}>
              <AppText size={15} weight="700" style={{ marginBottom: 10 }}>{t.home_expenses_by_category}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                <DonutChart
                  segments={data.breakdown.slice(0, 6).map((c) => ({ value: c.total, color: c.color }))}
                  centerTop={t.home_total}
                  centerValue={formatAmount(data.totals.expense)}
                  centerBottom={symbol}
                />
                <View style={{ flex: 1, gap: 9 }}>
                  {data.breakdown.slice(0, 6).map((cat) => (
                    <View key={cat.categoryId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: cat.color }} />
                      <AppText size={12} weight="500" style={{ flex: 1 }} numberOfLines={1}>{cat.name}</AppText>
                      <AppText size={12} weight="600" color={colors.textSecondary}>
                        {Math.round((cat.total / Math.max(1, data.totals.expense)) * 100)}%
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
            </Card>
          ) : null}

          {/* Average check */}
          {data.avgCheck.length > 0 ? (
            <Card style={{ marginTop: 16 }}>
              <AppText size={15} weight="700" style={{ marginBottom: 14 }}>{t.stats_avg_check}</AppText>
              <RankBars
                items={data.avgCheck.map((row) => ({
                  label: row.name,
                  valueLabel: formatMoney(row.avg, symbol),
                  fraction: row.avg / (data.avgCheck[0]?.avg ?? 1),
                  color: row.color,
                }))}
              />
            </Card>
          ) : null}

          {/* Top expenses */}
          {data.top.length > 0 ? (
            <Card style={{ marginTop: 16 }}>
              <AppText size={15} weight="700" style={{ marginBottom: 14 }}>{t.stats_top_expenses}</AppText>
              <View style={{ gap: 14 }}>
                {data.top.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </View>
            </Card>
          ) : null}

          {/* Month comparison */}
          <Card style={{ marginTop: 16, marginBottom: 8 }}>
            <AppText size={15} weight="700" style={{ marginBottom: 16 }}>
              {t.stats_compare_with(monthName(data.prevMonth, lang))}
            </AppText>
            <PairedBars
              groups={[
                { label: t.stats_incomes, a: data.prevTotals.income, b: data.compareTotals.income },
                { label: t.stats_expenses, a: data.prevTotals.expense, b: data.compareTotals.expense },
              ]}
              colorA={colors.textMuted}
              colorB={colors.blue}
              height={90}
              barWidth={22}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: colors.textMuted }} />
                <AppText size={11} weight="600" color={colors.textSecondary}>{monthName(data.prevMonth, lang)}</AppText>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: colors.blue }} />
                <AppText size={11} weight="600" color={colors.textSecondary}>{monthName(data.compareMonth, lang)}</AppText>
              </View>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}
