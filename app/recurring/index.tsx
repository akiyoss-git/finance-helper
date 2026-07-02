import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/Icon';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { FAB } from '@/components/ui/FAB';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort } from '@/utils/dates';
import type { Frequency } from '@/types';

export default function RecurringScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const { data: templates, loading } = useDbQuery(() => recurringRepo.list());

  const freqLabel: Record<Frequency, string> = {
    daily: t.recurring_daily,
    weekly: t.recurring_weekly,
    monthly: t.recurring_monthly,
    yearly: t.recurring_yearly,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90}>
        <ScreenHeader title={t.recurring_title} />

        {loading || !templates ? (
          <SkeletonList rows={5} />
        ) : templates.length === 0 ? (
          <EmptyState icon="Repeat" title={t.recurring_empty} color={colors.purple} />
        ) : (
          <View style={{ gap: 12 }}>
            {templates.map((item) => (
              <Pressable key={item.id} onPress={() => router.push(`/recurring/${item.id}` as never)}>
                <Card padding={14} radius={radii.lg} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, opacity: item.isActive ? 1 : 0.55 }}>
                  <IconBadge name={item.categoryIcon} color={item.categoryColor} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText size={14} weight="600" numberOfLines={1}>
                      {item.comment && item.comment.length > 0 ? item.comment : item.categoryName}
                    </AppText>
                    <AppText size={12} color={item.isActive ? colors.textMuted : colors.orange} style={{ marginTop: 1 }}>
                      {item.isActive
                        ? `${freqLabel[item.frequency]} · ${t.recurring_next.toLowerCase()}: ${formatDateShort(item.nextRunDate, lang)}`
                        : t.recurring_paused}
                    </AppText>
                  </View>
                  <AppText
                    size={14}
                    weight="700"
                    mono
                    color={item.templateType === 'income' ? colors.greenLight : colors.redLight}
                  >
                    {item.templateType === 'income'
                      ? formatMoney(item.amount, symbol, { explicitPlus: true })
                      : formatMoney(-item.amount, symbol)}
                  </AppText>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </Screen>
      <FAB onPress={() => router.push('/recurring/add' as never)} bottom={24} colors={['#8B5CF6', '#7C3AED']} />
    </View>
  );
}
