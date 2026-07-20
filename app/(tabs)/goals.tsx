import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { IconBadge } from '@/components/ui/Icon';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { FAB } from '@/components/ui/FAB';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { goalsRepo } from '@/database/repositories/goalsRepo';
import { purchasesRepo } from '@/database/repositories/purchasesRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { forecastGoalDate } from '@/features/goals/forecast';
import { formatDateShort } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import type { Goal, Priority } from '@/types';

function priorityBadge(priority: Priority, t: { priority_low: string; priority_medium: string; priority_high: string }) {
  switch (priority) {
    case 'high':
      return { label: t.priority_high, color: '#FCA5A5', bg: 'rgba(239,68,68,0.2)' };
    case 'medium':
      return { label: t.priority_medium, color: '#FCD34D', bg: 'rgba(245,158,11,0.2)' };
    default:
      return { label: t.priority_low, color: '#93C5FD', bg: 'rgba(59,130,246,0.2)' };
  }
}

export default function GoalsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [addOpen, setAddOpen] = useState(false);

  const { data, loading } = useDbQuery(async () => {
    const [goals, purchases] = await Promise.all([goalsRepo.list(), purchasesRepo.list()]);
    const contributions = goals[0] ? await goalsRepo.contributions(goals[0].id) : [];
    return { goals, purchases, heroContributions: contributions };
  });

  const hero: Goal | undefined = data?.goals[0];
  const rest = data?.goals.slice(1) ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={90}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
          <AppText size={24} weight="800">{t.goals_title}</AppText>
        </View>

        {loading || !data ? (
          <View style={{ marginTop: 16 }}>
            <SkeletonList rows={4} />
          </View>
        ) : data.goals.length === 0 && data.purchases.length === 0 ? (
          <EmptyState icon="Target" title={t.goals_empty} color={colors.purple} />
        ) : (
          <>
            {/* Hero goal */}
            {hero ? (
              <Animated.View entering={FadeInDown.duration(300)}>
                <Pressable onPress={() => router.push(`/goal/${hero.id}` as never)} style={{ marginTop: 16 }}>
                  <LinearGradient
                    colors={['#3B2A6B', colors.surface]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: radii.xxl - 2, padding: 20, borderWidth: 1, borderColor: 'rgba(139,92,246,0.25)' }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                      <ProgressRing
                        progress={hero.savedAmount / Math.max(1, hero.targetAmount)}
                        size={92}
                        strokeWidth={8}
                        color={colors.purpleLight}
                        trackColor="rgba(255,255,255,0.1)"
                        labelSize={19}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        {(() => {
                          const badge = priorityBadge(hero.priority, t);
                          return (
                            <View style={{ alignSelf: 'flex-start', backgroundColor: badge.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 }}>
                              <AppText size={10} weight="700" color={badge.color} style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>
                                {badge.label}
                              </AppText>
                            </View>
                          );
                        })()}
                        <AppText size={17} weight="700" style={{ marginTop: 8 }} numberOfLines={1} color="#FFFFFF">
                          {hero.title}
                        </AppText>
                        <AppText size={13} weight="600" color="#C4B5FD" mono style={{ marginTop: 4 }}>
                          {formatMoney(hero.savedAmount, symbol, { bare: true })} / {formatMoney(hero.targetAmount, symbol)}
                        </AppText>
                      </View>
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        marginTop: 16,
                        paddingTop: 14,
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <View>
                        <AppText size={11} color={colors.textSecondary}>{t.goals_left}</AppText>
                        <AppText size={14} weight="700" mono style={{ marginTop: 2 }} color="#FFFFFF">
                          {formatMoney(Math.max(0, hero.targetAmount - hero.savedAmount), symbol)}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <AppText size={11} color={colors.textSecondary}>{t.goals_forecast}</AppText>
                        <AppText size={14} weight="700" color={colors.greenLight} style={{ marginTop: 2 }}>
                          {(() => {
                            const forecast = forecastGoalDate(hero, data.heroContributions);
                            return forecast ? formatDateShort(forecast, lang) : '—';
                          })()}
                        </AppText>
                      </View>
                    </View>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            ) : null}

            {/* Other goals grid */}
            {rest.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 }}>
                {rest.map((goal) => (
                  <Pressable
                    key={goal.id}
                    onPress={() => router.push(`/goal/${goal.id}` as never)}
                    style={{ width: '48%', flexGrow: 1, minWidth: 150 }}
                  >
                    <Card padding={16} radius={20} style={{ opacity: goal.status === 'paused' ? 0.55 : 1 }}>
                      <ProgressRing
                        progress={goal.savedAmount / Math.max(1, goal.targetAmount)}
                        size={56}
                        strokeWidth={6}
                        color={goal.status === 'completed' ? colors.green : colors.blue}
                      />
                      <AppText size={14} weight="600" style={{ marginTop: 12 }} numberOfLines={1}>
                        {goal.title}
                      </AppText>
                      <AppText size={12} color={colors.textMuted} mono style={{ marginTop: 3 }}>
                        {formatMoney(goal.savedAmount, symbol, { bare: true })} / {formatMoney(goal.targetAmount, symbol, { bare: true })}
                      </AppText>
                    </Card>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {/* Big purchases: full list (spec 6.6/6.8) */}
            {data.purchases.length > 0 ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 }}>
                  <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
                    {t.goals_purchases}
                  </AppText>
                  <Pressable onPress={() => router.push('/purchase/add' as never)}>
                    <AppText size={13} weight="600" color={colors.blue}>{t.add}</AppText>
                  </Pressable>
                </View>
                <View style={{ gap: 12 }}>
                  {data.purchases.map((purchase) => {
                    const done = purchase.status === 'completed' || purchase.status === 'cancelled';
                    return (
                      <Pressable key={purchase.id} onPress={() => router.push(`/purchase/${purchase.id}` as never)}>
                        <Card padding={14} radius={radii.lg} style={{ opacity: done ? 0.55 : 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                            <IconBadge
                              name="ShoppingBag"
                              color={purchase.status === 'completed' ? colors.green : colors.blue}
                              box={38}
                              size={18}
                              radius={12}
                            />
                            <AppText size={14} weight="600" style={{ flex: 1 }} numberOfLines={1}>{purchase.title}</AppText>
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
              </>
            ) : null}
          </>
        )}
      </Screen>
      <FAB onPress={() => setAddOpen(true)} bottom={24} colors={['#8B5CF6', '#7C3AED']} />

      {/* Create: goal or big purchase */}
      <BottomSheet visible={addOpen} onClose={() => setAddOpen(false)} title={t.add}>
        <View style={{ gap: 10 }}>
          {([
            ['Target', colors.purple, t.goals_new, '/goal/add'],
            ['ShoppingBag', colors.blue, t.purchases_new, '/purchase/add'],
          ] as const).map(([icon, color, label, path]) => (
            <Pressable
              key={path}
              onPress={() => {
                haptics.selection();
                setAddOpen(false);
                setTimeout(() => router.push(path as never), 120);
              }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.lg,
                padding: 15,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <IconBadge name={icon} color={color} box={44} size={21} />
              <AppText size={15} weight="700">{label}</AppText>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
