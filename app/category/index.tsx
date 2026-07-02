import React, { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { SkeletonList } from '@/components/ui/Skeleton';
import { FAB } from '@/components/ui/FAB';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import type { Category } from '@/types';

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);
  const [showHidden, setShowHidden] = useState(false);

  const { data: categories, loading } = useDbQuery(() => categoriesRepo.list(undefined, true));

  const visible = (categories ?? []).filter((c) => showHidden || !c.isArchived);
  const expense = visible.filter((c) => c.type === 'expense');
  const income = visible.filter((c) => c.type === 'income');

  const row = (cat: Category) => (
    <Pressable key={cat.id} onPress={() => router.push(`/category/${cat.id}` as never)}>
      <Card padding={13} radius={radii.md + 1} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: cat.isArchived ? 0.5 : 1 }}>
        <IconBadge name={cat.icon} color={cat.color} box={38} size={18} radius={12} />
        <View style={{ flex: 1 }}>
          <AppText size={14} weight="600">{cat.name}</AppText>
          {cat.budgetLimit ? (
            <AppText size={12} color={colors.textMuted} mono style={{ marginTop: 1 }}>
              {formatMoney(cat.budgetLimit, symbol)}
            </AppText>
          ) : null}
        </View>
        {cat.isArchived ? <AppText size={11} weight="600" color={colors.textMuted}>{t.hidden}</AppText> : null}
        <Icon name="ChevronRight" size={17} color={colors.textFaint} />
      </Card>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90}>
        <ScreenHeader title={t.categories_title} />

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
            paddingVertical: 6,
            marginBottom: 16,
          }}
        >
          <AppText size={13} weight="600">{t.categories_show_hidden}</AppText>
          <Switch
            value={showHidden}
            onValueChange={setShowHidden}
            trackColor={{ false: colors.surfaceAlt, true: colors.blue }}
            thumbColor="#FFFFFF"
          />
        </View>

        {loading || !categories ? (
          <SkeletonList rows={8} />
        ) : (
          <>
            <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
              {t.categories_expense.toUpperCase()}
            </AppText>
            <View style={{ gap: 8 }}>{expense.map(row)}</View>

            <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginTop: 22, marginBottom: 10 }}>
              {t.categories_income.toUpperCase()}
            </AppText>
            <View style={{ gap: 8 }}>{income.map(row)}</View>
          </>
        )}
      </Screen>
      <FAB onPress={() => router.push('/category/add' as never)} bottom={24} />
    </View>
  );
}
