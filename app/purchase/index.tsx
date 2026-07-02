import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { FAB } from '@/components/ui/FAB';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { purchasesRepo } from '@/database/repositories/purchasesRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort } from '@/utils/dates';
import type { PurchaseStatus } from '@/types';

export default function PurchasesScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const { data: purchases, loading } = useDbQuery(() => purchasesRepo.list());

  const statusMeta = (status: PurchaseStatus): { label: string; color: string } => {
    switch (status) {
      case 'planned':
        return { label: t.purchases_status_planned, color: colors.textMuted };
      case 'in_progress':
        return { label: t.purchases_status_in_progress, color: colors.blue };
      case 'completed':
        return { label: t.purchases_status_completed, color: colors.green };
      case 'cancelled':
        return { label: t.purchases_status_cancelled, color: colors.red };
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90}>
        <ScreenHeader title={t.purchases_title} />

        {loading || !purchases ? (
          <SkeletonList rows={5} />
        ) : purchases.length === 0 ? (
          <EmptyState icon="ShoppingBag" title={t.purchases_empty} />
        ) : (
          <View style={{ gap: 12 }}>
            {purchases.map((purchase) => {
              const meta = statusMeta(purchase.status);
              const done = purchase.status === 'completed' || purchase.status === 'cancelled';
              return (
                <Pressable key={purchase.id} onPress={() => router.push(`/purchase/${purchase.id}` as never)}>
                  <Card padding={14} radius={radii.lg} style={{ opacity: done ? 0.55 : 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                      <IconBadge name="ShoppingBag" color={meta.color === colors.textMuted ? colors.blue : meta.color} box={38} size={18} radius={12} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <AppText size={14} weight="600" numberOfLines={1}>{purchase.title}</AppText>
                        <AppText size={11} weight="600" color={meta.color} style={{ marginTop: 1 }}>
                          {meta.label}
                          {purchase.purchaseDate ? ` · ${formatDateShort(purchase.purchaseDate, lang)}` : ''}
                        </AppText>
                      </View>
                      <AppText size={12} weight="600" color={colors.textSecondary} mono>
                        {formatMoney(purchase.savedAmount, symbol, { bare: true })} / {formatMoney(purchase.cost, symbol, { bare: true })}
                      </AppText>
                    </View>
                    <ProgressBar
                      progress={purchase.savedAmount / Math.max(1, purchase.cost)}
                      color={purchase.status === 'completed' ? colors.green : colors.blue}
                      height={6}
                    />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </Screen>
      <FAB onPress={() => router.push('/purchase/add' as never)} bottom={24} />
    </View>
  );
}
