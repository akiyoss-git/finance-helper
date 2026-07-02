import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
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
  monthName,
  monthRange,
  shiftMonthKey,
  todayISO,
} from '@/utils/dates';

type Period = 'week' | 'month' | 'year';

function rangeFor(period: Period): { from: string; to: string } {
  const today = todayISO();
  if (period === 'week') return { from: addDaysISO(today, -6), to: today };
  if (period === 'month') return monthRange(currentMonthKey());
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

async function loadStats(period: Period) {
  const { from, to } = rangeFor(period);
  const month = currentMonthKey();
  const prevMonth = shiftMonthKey(month, -1);
  const [totals, daily, monthly, breakdown, top, avgCheck, prevTotals] = await Promise.all([
    transactionsRepo.totals(from, to),
    transactionsRepo.dailyExpenses(from, to),
    transactionsRepo.monthlyDynamics(Number(todayISO().slice(0, 4))),
    transactionsRepo.categoryBreakdown(from, to),
    transactionsRepo.topExpenses(from, to, 5),
    transactionsRepo.averageCheck(from, to),
    transactionsRepo.monthTotals(prevMonth),
  ]);
  return { from, to, totals, daily, monthly, breakdown, top, avgCheck, prevTotals, prevMonth };
}

export default function StatisticsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const [period, setPeriod] = useState<Period>('month');
  const { data, loading } = useDbQuery(() => loadStats(period), [period]);

  const days = data ? Math.max(1, daysBetween(data.from, data.to) + 1) : 1;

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

          {/* Top categories */}
          {data.breakdown.length > 0 ? (
            <Card style={{ marginTop: 16 }}>
              <AppText size={15} weight="700" style={{ marginBottom: 14 }}>{t.stats_top_categories}</AppText>
              <RankBars
                items={data.breakdown.slice(0, 5).map((cat) => ({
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
                { label: t.stats_incomes, a: data.prevTotals.income, b: data.totals.income },
                { label: t.stats_expenses, a: data.prevTotals.expense, b: data.totals.expense },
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
                <AppText size={11} weight="600" color={colors.textSecondary}>{monthName(currentMonthKey(), lang)}</AppText>
              </View>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}
