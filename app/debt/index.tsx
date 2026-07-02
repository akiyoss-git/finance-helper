import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { FAB } from '@/components/ui/FAB';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { debtsRepo } from '@/database/repositories/debtsRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort } from '@/utils/dates';
import type { DebtDirection, DebtStatus } from '@/types';

export default function DebtsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const [direction, setDirection] = useState<DebtDirection>('owed_to_me');

  const { data: debts, loading } = useDbQuery(() => debtsRepo.list(direction), [direction]);

  const statusMeta = (status: DebtStatus): { label: string; color: string } => {
    switch (status) {
      case 'active':
        return { label: t.debts_status_active, color: colors.orange };
      case 'partial':
        return { label: t.debts_status_partial, color: colors.blue };
      case 'closed':
        return { label: t.debts_status_closed, color: colors.green };
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90}>
        <ScreenHeader title={t.debts_title} />

        <SegmentedControl<DebtDirection>
          options={[
            { value: 'owed_to_me', label: t.debts_owed_to_me, color: colors.green },
            { value: 'i_owe', label: t.debts_i_owe, color: colors.red },
          ]}
          value={direction}
          onChange={setDirection}
          style={{ marginBottom: 16 }}
        />

        {loading || !debts ? (
          <SkeletonList rows={4} />
        ) : debts.length === 0 ? (
          <EmptyState icon="HandCoins" title={t.debts_empty} color={colors.orange} />
        ) : (
          <View style={{ gap: 12 }}>
            {debts.map((debt) => {
              const meta = statusMeta(debt.status);
              const paidFraction = debt.amount > 0 ? (debt.amount - debt.remainingAmount) / debt.amount : 0;
              return (
                <Pressable key={debt.id} onPress={() => router.push(`/debt/${debt.id}` as never)}>
                  <Card padding={14} radius={radii.lg} style={{ opacity: debt.status === 'closed' ? 0.55 : 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      <IconBadge
                        name={direction === 'owed_to_me' ? 'ArrowDownLeft' : 'ArrowUpRight'}
                        color={direction === 'owed_to_me' ? colors.green : colors.red}
                        box={38}
                        size={18}
                        radius={12}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <AppText size={14} weight="600" numberOfLines={1}>{debt.counterparty}</AppText>
                        <AppText size={11} weight="600" color={meta.color} style={{ marginTop: 1 }}>
                          {meta.label}
                          {debt.dueDate ? ` · ${formatDateShort(debt.dueDate, lang)}` : ''}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText size={14} weight="700" mono>{formatMoney(debt.remainingAmount, symbol)}</AppText>
                        <AppText size={11} color={colors.textMuted} mono style={{ marginTop: 1 }}>
                          / {formatMoney(debt.amount, symbol, { bare: true })}
                        </AppText>
                      </View>
                    </View>
                    <ProgressBar progress={paidFraction} color={colors.green} height={6} />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </Screen>
      <FAB onPress={() => router.push('/debt/add' as never)} bottom={24} colors={['#F59E0B', '#D97706']} />
    </View>
  );
}
