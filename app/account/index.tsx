import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import type { AccountType, AccountWithBalance } from '@/types';

export default function AccountsScreen() {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);

  const { data: accounts, loading } = useDbQuery(() => accountsRepo.list(true));
  const active = accounts?.filter((a) => !a.isArchived) ?? [];
  const archived = accounts?.filter((a) => a.isArchived) ?? [];
  const total = active.filter((a) => a.includeInTotal).reduce((s, a) => s + a.balance, 0);

  const typeLabel = (type: AccountType) =>
    ({
      cash: t.accounts_type_cash,
      card: t.accounts_type_card,
      deposit: t.accounts_type_deposit,
      credit: t.accounts_type_credit,
      ewallet: t.accounts_type_ewallet,
    })[type];

  const row = (acc: AccountWithBalance, dimmed = false) => (
    <Pressable key={acc.id} onPress={() => router.push(`/account/${acc.id}` as never)}>
      <Card padding={15} radius={radii.lg} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, opacity: dimmed ? 0.55 : 1 }}>
        <IconBadge name={acc.icon} color={acc.color} box={44} size={21} />
        <View style={{ flex: 1 }}>
          <AppText size={15} weight="600">{acc.name}</AppText>
          <AppText size={12} color={colors.textMuted} style={{ marginTop: 1 }}>{typeLabel(acc.type)}</AppText>
        </View>
        <AppText size={15} weight="700" mono>{formatMoney(acc.balance, currencySymbol(acc.currency))}</AppText>
      </Card>
    </Pressable>
  );

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={t.accounts_title}
        right={
          <Pressable
            onPress={() => router.push('/account/add' as never)}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="Plus" size={19} color={colors.textSecondary} />
          </Pressable>
        }
      />

      {loading || !accounts ? (
        <SkeletonList rows={5} />
      ) : (
        <>
          <LinearGradient
            colors={['#1E3A8A', '#191d27']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: radii.xl, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}
          >
            <AppText size={13} weight="500" color="rgba(255,255,255,0.72)">
              {t.accounts_total_on(active.length)}
            </AppText>
            <AppText size={32} weight="800" color="#FFFFFF" mono style={{ marginTop: 6, letterSpacing: -0.5 }}>
              {formatMoney(total, currencySymbol(currency))}
            </AppText>
          </LinearGradient>

          {active.length === 0 && archived.length === 0 ? (
            <EmptyState icon="CreditCard" title={t.accounts_empty} />
          ) : (
            <View style={{ gap: 12, marginTop: 16 }}>
              {active.map((acc) => row(acc))}
              <Pressable
                onPress={() => router.push('/account/add' as never)}
                style={{
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: tint(colors.blue, 0.5),
                  borderRadius: radii.lg,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                }}
              >
                <Icon name="Plus" size={20} color={colors.blue} strokeWidth={2.2} />
                <AppText size={14} weight="700" color={colors.blue}>{t.accounts_add}</AppText>
              </Pressable>

              {archived.length > 0 ? (
                <>
                  <AppText size={13} weight="700" color={colors.textMuted} style={{ letterSpacing: 0.5, marginTop: 12 }}>
                    {t.accounts_archived_section}
                  </AppText>
                  {archived.map((acc) => row(acc, true))}
                </>
              ) : null}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
