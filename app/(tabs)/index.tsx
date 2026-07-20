import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { FAB } from '@/components/ui/FAB';
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton';
import { ProgressBar, progressColor } from '@/components/ui/ProgressBar';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { DonutChart } from '@/components/charts/DonutChart';
import { PairedBars } from '@/components/charts/PairedBars';
import { AddActionSheet } from '@/components/AddActionSheet';
import { gradientFor, radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { goalsRepo } from '@/database/repositories/goalsRepo';
import { budgetsRepo } from '@/database/repositories/budgetsRepo';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { formatAmount, formatMoney } from '@/utils/money';
import { CREDIT_CATEGORY_NAME, currencySymbol } from '@/constants';
import {
  currentMonthKey,
  formatDateHeader,
  formatDateShort,
  monthName,
  monthRange,
  todayISO,
} from '@/utils/dates';

async function loadDashboard() {
  const month = currentMonthKey();
  const { from, to } = monthRange(month);
  const [total, accounts, totals, breakdown, weekly, recent, goal, budgetProgress, recurring] =
    await Promise.all([
      accountsRepo.totalBalance(),
      accountsRepo.list(false),
      transactionsRepo.monthTotals(month),
      transactionsRepo.categoryBreakdown(from, to),
      transactionsRepo.weeklyDynamics(month),
      transactionsRepo.recent(6),
      goalsRepo.nearest(),
      budgetsRepo.progress(month),
      recurringRepo.list(),
    ]);
  // Dashboard shows only loan payments: credit-category templates plus any
  // template explicitly marked as a loan (total debt or end date filled in).
  const creditPayments = recurring
    .filter(
      (r) =>
        r.isActive &&
        (r.categoryName === CREDIT_CATEGORY_NAME || (r.totalDebt !== null && r.totalDebt > 0) || r.endDate !== null),
    )
    .sort((a, b) => a.nextRunDate.localeCompare(b.nextRunDate));
  const creditPaid = await transactionsRepo.sumByRecurringIds(creditPayments.map((r) => r.id));
  return { month, total, accounts, totals, breakdown, weekly, recent, goal, budgetProgress, creditPayments, creditPaid };
}

export default function DashboardScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const [addOpen, setAddOpen] = useState(false);
  const { data, loading, reload } = useDbQuery(loadDashboard);

  const donut = useMemo(() => {
    if (!data || data.breakdown.length === 0) return null;
    const top = data.breakdown.slice(0, 5);
    const rest = data.breakdown.slice(5).reduce((s, c) => s + c.total, 0);
    const segments = top.map((c) => ({ value: c.total, color: c.color }));
    if (rest > 0) segments.push({ value: rest, color: colors.textMuted });
    const totalSpent = data.breakdown.reduce((s, c) => s + c.total, 0);
    return { segments, top, totalSpent };
  }, [data, colors.textMuted]);

  const budget = useMemo(() => {
    if (!data || data.budgetProgress.length === 0) return null;
    const limit = data.budgetProgress.reduce((s, b) => s + b.limitAmount, 0);
    const spent = data.budgetProgress.reduce((s, b) => s + b.spent, 0);
    if (limit === 0) return null;
    return { percent: Math.round((spent / limit) * 100), progress: spent / limit };
  }, [data]);

  const quickAction = (icon: string, color: string, label: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 15,
          backgroundColor: tint(color, 0.14),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={21} color={color} strokeWidth={2.2} />
      </View>
      <AppText size={11} weight="600" color={colors.textSecondary}>{label}</AppText>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90} onRefresh={reload} refreshing={false}>
        {/* Date header — the screen's visual anchor (spec 6.1) */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
          <View style={{ flex: 1 }}>
            <AppText size={21} weight="700">{formatDateHeader(todayISO(), lang)}</AppText>
          </View>
          <Pressable
            onPress={() => router.push('/settings' as never)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              overflow: 'hidden',
            }}
          >
            <LinearGradient
              colors={['#3B82F6', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="Wallet" size={18} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>

        {loading || !data ? (
          <View style={{ marginTop: 16 }}>
            <Skeleton height={170} radius={26} style={{ marginBottom: 16 }} />
            <SkeletonList rows={4} />
          </View>
        ) : (
          <>
            {/* Balance card */}
            <Animated.View entering={FadeIn.duration(300)} style={{ marginTop: 16 }}>
              <LinearGradient
                colors={['#1E3A8A', '#3B2A6B', '#191d27']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  borderRadius: radii.xxl,
                  padding: 22,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.08)',
                }}
              >
                <AppText size={13} weight="500" color="rgba(255,255,255,0.72)">
                  {t.home_balance} · {t.home_accounts_count(data.accounts.length)}
                </AppText>
                <AppText size={35} weight="800" color="#FFFFFF" mono style={{ marginTop: 6, letterSpacing: -0.5 }}>
                  {formatMoney(data.total, symbol)}
                </AppText>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
                  <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 15, padding: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Icon name="ArrowUp" size={13} color="#4ADE80" strokeWidth={2.6} />
                      <AppText size={12} weight="600" color="#4ADE80">{t.home_income}</AppText>
                    </View>
                    <AppText size={16} weight="700" color="#FFFFFF" mono style={{ marginTop: 5 }}>
                      {formatMoney(data.totals.income, symbol)}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 15, padding: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Icon name="ArrowDown" size={13} color="#F87171" strokeWidth={2.6} />
                      <AppText size={12} weight="600" color="#F87171">{t.home_expense}</AppText>
                    </View>
                    <AppText size={16} weight="700" color="#FFFFFF" mono style={{ marginTop: 5 }}>
                      {formatMoney(data.totals.expense, symbol)}
                    </AppText>
                  </View>
                </View>
              </LinearGradient>
            </Animated.View>

            {/* Quick actions */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
              {quickAction('Plus', colors.green, t.home_income, () => router.push('/transaction/add?type=income' as never))}
              {quickAction('Minus', colors.red, t.home_expense, () => router.push('/transaction/add?type=expense' as never))}
              {quickAction('ArrowLeftRight', colors.blue, t.home_transfer, () => router.push('/account/transfer' as never))}
              {quickAction('Target', colors.purple, t.home_goal, () => router.push('/goals' as never))}
            </View>

            {/* Accounts widget */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 12 }}>
              <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
                {t.home_my_accounts}
              </AppText>
              <Pressable onPress={() => router.push('/account' as never)}>
                <AppText size={13} weight="600" color={colors.blue}>{t.show_all}</AppText>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {data.accounts.map((acc) => (
                <Pressable key={acc.id} onPress={() => router.push(`/account/${acc.id}` as never)}>
                  <LinearGradient
                    colors={gradientFor(acc.color)}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ width: 150, borderRadius: radii.lg, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        backgroundColor: 'rgba(255,255,255,0.12)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name={acc.icon} size={17} color="#FFFFFF" />
                    </View>
                    <AppText size={12} color="rgba(255,255,255,0.7)" style={{ marginTop: 16 }} numberOfLines={1}>
                      {acc.name}
                    </AppText>
                    <AppText size={17} weight="800" color="#FFFFFF" mono style={{ marginTop: 2 }}>
                      {formatMoney(acc.balance, currencySymbol(acc.currency))}
                    </AppText>
                  </LinearGradient>
                </Pressable>
              ))}
              <Pressable
                onPress={() => router.push('/account/add' as never)}
                style={{
                  width: 110,
                  borderRadius: radii.lg,
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: tint(colors.blue, 0.5),
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Icon name="Plus" size={22} color={colors.blue} />
                <AppText size={12} weight="700" color={colors.blue}>{t.accounts_add}</AppText>
              </Pressable>
            </ScrollView>

            {/* Category donut */}
            {donut ? (
              <Card style={{ marginTop: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <AppText size={15} weight="700">{t.home_expenses_by_category}</AppText>
                  <AppText size={12} weight="600" color={colors.textMuted}>{monthName(data.month, lang)}</AppText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                  <DonutChart
                    segments={donut.segments}
                    centerTop={t.home_total}
                    centerValue={formatAmount(donut.totalSpent)}
                    centerBottom={symbol}
                  />
                  <View style={{ flex: 1, gap: 9 }}>
                    {donut.top.map((cat) => (
                      <View key={cat.categoryId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: cat.color }} />
                        <AppText size={12} weight="500" color={colors.text} style={{ flex: 1 }} numberOfLines={1}>
                          {cat.name}
                        </AppText>
                        <AppText size={12} weight="600" color={colors.textSecondary}>
                          {Math.round((cat.total / donut.totalSpent) * 100)}%
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              </Card>
            ) : null}

            {/* Weekly dynamics */}
            {data.weekly.some((w) => w.income > 0 || w.expense > 0) ? (
              <Card style={{ marginTop: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
                  <AppText size={15} weight="700">{t.home_weekly_dynamics}</AppText>
                  <AppText size={12} weight="600" color={colors.textMuted}>{monthName(data.month, lang)}</AppText>
                </View>
                <PairedBars
                  groups={[0, 1, 2, 3, 4]
                    .map((week) => {
                      const row = data.weekly.find((w) => w.week === week);
                      return { label: `${t.home_week_short}${week + 1}`, a: row?.income ?? 0, b: row?.expense ?? 0 };
                    })
                    .filter((g, i) => i < 4 || g.a > 0 || g.b > 0)}
                />
              </Card>
            ) : null}

            {/* Goal + budget widgets */}
            {(data.goal || budget) ? (
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                {data.goal ? (
                  <Pressable style={{ flex: 1 }} onPress={() => router.push(`/goal/${data.goal?.id}` as never)}>
                    <Card padding={16} radius={20} style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <ProgressRing progress={data.goal.savedAmount / Math.max(1, data.goal.targetAmount)} size={52} strokeWidth={5} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <AppText size={11} weight="600" color={colors.textMuted}>{t.home_nearest_goal}</AppText>
                          <AppText size={13} weight="700" numberOfLines={1}>{data.goal.title}</AppText>
                        </View>
                      </View>
                    </Card>
                  </Pressable>
                ) : null}
                {budget ? (
                  <Pressable style={{ flex: 1 }} onPress={() => router.push('/planning' as never)}>
                    <Card padding={16} radius={20} style={{ flex: 1 }}>
                      <AppText size={11} weight="600" color={colors.textMuted}>
                        {t.home_budget_of(monthName(data.month, lang))}
                      </AppText>
                      <AppText size={20} weight="800" mono style={{ marginTop: 3 }}>
                        {budget.percent}%
                        <AppText size={12} weight="600" color={colors.textMuted}> {t.home_used}</AppText>
                      </AppText>
                      <View style={{ marginTop: 9 }}>
                        <ProgressBar progress={budget.progress} color={progressColor(budget.progress, colors)} height={7} />
                      </View>
                    </Card>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Category limits (moved from the Planning tab per user request) */}
            {data.budgetProgress.length > 0 ? (
              <>
                <View style={{ marginTop: 22, marginBottom: 4 }}>
                  <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
                    {t.planning_limits}
                  </AppText>
                </View>
                <View style={{ gap: 16, marginTop: 10 }}>
                  {data.budgetProgress.map((item) => {
                    const ratio = item.limitAmount > 0 ? item.spent / item.limitAmount : 0;
                    const over = item.spent > item.limitAmount;
                    return (
                      <View key={item.categoryId}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <IconBadge name={item.categoryIcon} color={item.categoryColor} box={32} size={17} radius={10} />
                          <AppText size={14} weight="600" style={{ flex: 1 }} numberOfLines={1}>{item.categoryName}</AppText>
                          <AppText size={12} weight={over ? '700' : '600'} color={over ? colors.redLight : colors.textSecondary} mono>
                            {formatMoney(item.spent, symbol, { bare: true })} / {formatMoney(item.limitAmount, symbol, { bare: true })}
                          </AppText>
                        </View>
                        <ProgressBar progress={ratio} color={progressColor(ratio, colors)} height={8} />
                      </View>
                    );
                  })}
                </View>
              </>
            ) : null}

            {/* Loan payments: every active recurring template in the credit category */}
            {data.creditPayments.length > 0 ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 }}>
                  <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
                    {t.home_credits}
                  </AppText>
                  <Pressable onPress={() => router.push('/recurring' as never)}>
                    <AppText size={13} weight="600" color={colors.blue}>{t.show_all}</AppText>
                  </Pressable>
                </View>
                <View style={{ gap: 10 }}>
                  {data.creditPayments.map((payment) => {
                    const paid = data.creditPaid.get(payment.id) ?? 0;
                    const hasDebt = payment.totalDebt !== null && payment.totalDebt > 0;
                    const left = hasDebt ? Math.max(0, (payment.totalDebt ?? 0) - paid) : 0;
                    return (
                      <Pressable key={payment.id} onPress={() => router.push(`/recurring/${payment.id}` as never)}>
                        <Card padding={14} radius={20}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
                            <IconBadge name={payment.categoryIcon} color={payment.categoryColor} />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <AppText size={14} weight="600" numberOfLines={1}>
                                {payment.comment && payment.comment.length > 0 ? payment.comment : payment.categoryName}
                              </AppText>
                              <AppText size={12} weight="600" color={colors.orange} style={{ marginTop: 1 }}>
                                {formatDateShort(payment.nextRunDate, lang)}
                                {payment.endDate ? ` · ${t.credit_until(formatDateShort(payment.endDate, lang))}` : ''}
                              </AppText>
                            </View>
                            <AppText size={15} weight="700" mono>{formatMoney(payment.amount, symbol)}</AppText>
                          </View>
                          {hasDebt ? (
                            <View style={{ marginTop: 12 }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                <AppText size={11} weight="600" color={colors.textMuted}>
                                  {t.credit_paid_left(formatMoney(left, symbol))}
                                </AppText>
                                <AppText size={11} weight="600" color={colors.textSecondary} mono>
                                  {formatMoney(paid, symbol, { bare: true })} / {formatMoney(payment.totalDebt ?? 0, symbol, { bare: true })}
                                </AppText>
                              </View>
                              <ProgressBar
                                progress={paid / Math.max(1, payment.totalDebt ?? 0)}
                                color={colors.green}
                                height={6}
                              />
                            </View>
                          ) : null}
                        </Card>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {/* Recent transactions */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 }}>
              <AppText size={15} weight="700">{t.home_recent}</AppText>
              <Pressable onPress={() => router.push('/history' as never)}>
                <AppText size={13} weight="600" color={colors.blue}>{t.show_all}</AppText>
              </Pressable>
            </View>
            {data.recent.length === 0 ? (
              <EmptyState icon="Wallet" title={t.home_empty_title} text={t.home_empty_text} />
            ) : (
              <View style={{ gap: 16 }}>
                {data.recent.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} onPress={() => router.push(`/transaction/${tx.id}` as never)} />
                ))}
              </View>
            )}
          </>
        )}
      </Screen>
      <FAB onPress={() => setAddOpen(true)} bottom={24} />
      <AddActionSheet visible={addOpen} onClose={() => setAddOpen(false)} />
    </View>
  );
}
