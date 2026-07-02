import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { budgetsRepo } from '@/database/repositories/budgetsRepo';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol, DEFAULT_CATEGORIES } from '@/constants';
import { currentMonthKey, monthName } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

interface LimitRow {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  /** Percent mode when true, fixed amount otherwise. */
  percentMode: boolean;
  percent: number;
  amount: number;
  amountText: string;
}

export default function BudgetLimitsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const month = currentMonthKey();

  const { data } = useDbQuery(async () => {
    const [budget, categories, progress] = await Promise.all([
      budgetsRepo.getOrCreate(month),
      categoriesRepo.list('expense'),
      budgetsRepo.progress(month),
    ]);
    return { budget, categories, progress };
  }, [month]);

  const [rows, setRows] = useState<LimitRow[] | null>(null);
  const plannedIncome = data?.budget.plannedIncome ?? 0;

  useEffect(() => {
    if (!data || rows !== null) return;
    setRows(
      data.categories.map((cat) => {
        const existing = data.progress.find((p) => p.categoryId === cat.id);
        const percentMode = existing ? existing.percent !== null : true;
        const percent = existing?.percent ?? 0;
        const amount = existing?.limitAmount ?? 0;
        return {
          categoryId: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          percentMode,
          percent,
          amount,
          amountText: amount > 0 ? String(amount / 100) : '',
        };
      }),
    );
  }, [data, rows]);

  const totalPercent = useMemo(() => {
    if (!rows) return 0;
    return rows.reduce((sum, row) => {
      if (row.percentMode) return sum + row.percent;
      return sum + (plannedIncome > 0 ? (row.amount / plannedIncome) * 100 : 0);
    }, 0);
  }, [rows, plannedIncome]);

  const totalAmount = useMemo(() => {
    if (!rows) return 0;
    return rows.reduce(
      (sum, row) => sum + (row.percentMode ? Math.round((plannedIncome * row.percent) / 100) : row.amount),
      0,
    );
  }, [rows, plannedIncome]);

  const over = totalPercent > 100.001;
  const free = Math.max(0, plannedIncome - totalAmount);

  const patchRow = (categoryId: string, patch: Partial<LimitRow>) => {
    setRows((prev) => prev?.map((r) => (r.categoryId === categoryId ? { ...r, ...patch } : r)) ?? null);
  };

  const stepPercent = (row: LimitRow, delta: number) => {
    haptics.selection();
    patchRow(row.categoryId, { percent: Math.max(0, Math.min(100, row.percent + delta)) });
  };

  const resetDefaults = () => {
    haptics.medium();
    setRows((prev) =>
      prev?.map((row) => {
        const def = DEFAULT_CATEGORIES.find((d) => d.type === 'expense' && d.name === row.name);
        return { ...row, percentMode: true, percent: def?.budgetPercent ?? 0, amount: 0, amountText: '' };
      }) ?? null,
    );
  };

  const save = async () => {
    if (!rows) return;
    await budgetsRepo.setLimits(
      month,
      rows
        .map((row) => ({
          categoryId: row.categoryId,
          percent: row.percentMode ? row.percent : null,
          limitAmount: row.percentMode ? Math.round((plannedIncome * row.percent) / 100) : row.amount,
        }))
        .filter((l) => l.limitAmount > 0 || (l.percent !== null && l.percent > 0)),
    );
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={t.limits_title}
        right={
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 10,
            }}
          >
            <AppText size={12} weight="600">{monthName(month, lang)}</AppText>
          </View>
        }
      />

      {/* Header summary */}
      <Card padding={16} radius={radii.lg} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <AppText size={11} weight="600" color={colors.textMuted}>{t.planning_expected_income}</AppText>
          <AppText size={17} weight="800" mono style={{ marginTop: 2 }}>{formatMoney(plannedIncome, symbol)}</AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText size={11} weight="700" color={over ? colors.redLight : colors.greenLight}>
            {over ? t.limits_over : t.limits_distributed(Math.round(totalPercent))}
          </AppText>
          <AppText size={11} color={colors.textMuted} style={{ marginTop: 2 }}>
            {t.limits_free(formatMoney(free, symbol))}
          </AppText>
        </View>
      </Card>
      <View style={{ marginTop: 12 }}>
        <ProgressBar progress={totalPercent / 100} color={over ? colors.red : colors.green} height={8} />
      </View>

      {/* Category rows */}
      <View style={{ gap: 10, marginTop: 16 }}>
        {(rows ?? []).map((row) => {
          const limitAmount = row.percentMode ? Math.round((plannedIncome * row.percent) / 100) : row.amount;
          const noLimit = limitAmount === 0 && (!row.percentMode || row.percent === 0);
          return (
            <Card key={row.categoryId} padding={12} radius={15}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <IconBadge name={row.icon} color={row.color} box={34} size={17} radius={10} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText size={14} weight="600" numberOfLines={1}>{row.name}</AppText>
                  <AppText size={12} color={noLimit ? colors.textFaint : colors.textMuted} mono style={{ marginTop: 1 }}>
                    {noLimit ? t.planning_no_limit : formatMoney(limitAmount, symbol)}
                  </AppText>
                </View>
                {/* % / amount mode toggle */}
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    patchRow(row.categoryId, { percentMode: !row.percentMode });
                  }}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 5,
                    borderRadius: 8,
                    backgroundColor: colors.surfaceAlt,
                  }}
                >
                  <AppText size={11} weight="700" color={colors.textSecondary}>
                    {row.percentMode ? t.limits_mode_percent : t.limits_mode_amount}
                  </AppText>
                </Pressable>
                {row.percentMode ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 9,
                      backgroundColor: colors.background,
                      borderRadius: 11,
                      padding: 4,
                    }}
                  >
                    <Pressable
                      onPress={() => stepPercent(row, -1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppText size={15} weight="700" color={colors.textSecondary}>−</AppText>
                    </Pressable>
                    <AppText size={14} weight="800" mono style={{ minWidth: 34, textAlign: 'center' }}>
                      {row.percent}%
                    </AppText>
                    <Pressable
                      onPress={() => stepPercent(row, 1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        backgroundColor: colors.surfaceAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppText size={15} weight="700" color={colors.textSecondary}>+</AppText>
                    </Pressable>
                  </View>
                ) : (
                  <TextInput
                    value={row.amountText}
                    onChangeText={(text) => {
                      patchRow(row.categoryId, { amountText: text, amount: parseAmount(text) ?? 0 });
                    }}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    style={{
                      minWidth: 92,
                      textAlign: 'right',
                      backgroundColor: colors.background,
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      color: colors.text,
                      fontSize: 14,
                      fontFamily: 'Inter_700Bold',
                    }}
                  />
                )}
              </View>
            </Card>
          );
        })}
      </View>

      <Pressable onPress={resetDefaults} style={{ alignItems: 'center', marginTop: 18 }}>
        <AppText size={13} weight="600" color={colors.textSecondary}>{t.limits_reset_defaults}</AppText>
      </Pressable>

      <Button title={t.limits_save} onPress={save} disabled={over} style={{ marginTop: 16 }} />
    </Screen>
  );
}
