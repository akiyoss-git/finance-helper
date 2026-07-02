import React, { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonList } from '@/components/ui/Skeleton';
import { GoalForm } from '@/features/goals/GoalForm';
import { forecastGoalDate } from '@/features/goals/forecast';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { goalsRepo } from '@/database/repositories/goalsRepo';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [editing, setEditing] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupText, setTopupText] = useState('');
  const [topupAccountId, setTopupAccountId] = useState<string | null>(null);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data } = useDbQuery(async () => {
    const [goal, contributions, accounts] = await Promise.all([
      goalsRepo.getById(id),
      goalsRepo.contributions(id),
      accountsRepo.list(false),
    ]);
    return { goal, contributions, accounts };
  }, [id]);

  if (!data || !data.goal) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  const { goal, contributions, accounts } = data;

  if (editing) {
    return <GoalForm existing={goal} key={goal.id} />;
  }

  const progress = goal.savedAmount / Math.max(1, goal.targetAmount);
  const forecast = forecastGoalDate(goal, contributions);
  const topupAccount = accounts.find((a) => a.id === topupAccountId) ?? null;

  const submitTopup = async () => {
    const amount = parseAmount(topupText) ?? 0;
    if (amount <= 0) {
      haptics.error();
      showToast(t.tx_amount_required, 'error');
      return;
    }
    setTopupOpen(false);
    setTopupText('');
    const completed = await goalsRepo.contribute(goal.id, amount, todayISO(), topupAccountId);
    if (completed) {
      haptics.success();
      showToast(t.goals_completed_banner);
    } else {
      haptics.success();
      showToast(t.saved);
    }
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={goal.title}
        right={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => setEditing(true)}
              style={{
                width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surface,
                borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon name="Pencil" size={17} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              onPress={() => setDeleteOpen(true)}
              style={{
                width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surface,
                borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon name="Trash2" size={17} color={colors.red} />
            </Pressable>
          </View>
        }
      />

      {goal.photoUri ? (
        <Image source={{ uri: goal.photoUri }} style={{ height: 140, borderRadius: radii.lg, marginBottom: 16 }} resizeMode="cover" />
      ) : null}

      {goal.status === 'completed' ? (
        <View
          style={{
            backgroundColor: tint(colors.green, 0.14),
            borderWidth: 1,
            borderColor: tint(colors.green, 0.35),
            borderRadius: radii.md,
            padding: 14,
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <AppText size={14} weight="700" color={colors.greenLight}>{t.goals_completed_banner}</AppText>
        </View>
      ) : null}

      {/* Progress card */}
      <Card radius={radii.xl}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <ProgressRing progress={progress} size={92} strokeWidth={8} color={colors.purpleLight} labelSize={19} />
          <View style={{ flex: 1 }}>
            <AppText size={13} weight="600" color={colors.textSecondary} mono>
              {formatMoney(goal.savedAmount, symbol, { bare: true })} / {formatMoney(goal.targetAmount, symbol)}
            </AppText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
              <View>
                <AppText size={11} color={colors.textMuted}>{t.goals_left}</AppText>
                <AppText size={14} weight="700" mono style={{ marginTop: 2 }}>
                  {formatMoney(Math.max(0, goal.targetAmount - goal.savedAmount), symbol)}
                </AppText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <AppText size={11} color={colors.textMuted}>{t.goals_forecast}</AppText>
                <AppText size={14} weight="700" color={colors.greenLight} style={{ marginTop: 2 }}>
                  {forecast ? formatDateShort(forecast, lang) : '—'}
                </AppText>
              </View>
            </View>
          </View>
        </View>
        {goal.comment ? (
          <AppText size={13} color={colors.textSecondary} style={{ marginTop: 14, lineHeight: 19 }}>
            {goal.comment}
          </AppText>
        ) : null}
      </Card>

      {/* Status toggle (active/paused) */}
      {goal.status !== 'completed' ? (
        <View style={{ marginTop: 14 }}>
          <SegmentedControl<'active' | 'paused'>
            options={[
              { value: 'active', label: t.goals_status_active, color: colors.purple },
              { value: 'paused', label: t.goals_status_paused, color: colors.orange },
            ]}
            value={goal.status === 'paused' ? 'paused' : 'active'}
            onChange={(status) => {
              goalsRepo.setStatus(goal.id, status).then(() => haptics.selection());
            }}
          />
        </View>
      ) : null}

      <Button
        title={t.goals_topup}
        variant="purple"
        onPress={() => setTopupOpen(true)}
        style={{ marginTop: 14 }}
        disabled={goal.status === 'completed'}
      />

      {/* Contribution history */}
      <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginTop: 24, marginBottom: 12 }}>
        {t.goals_history.toUpperCase()}
      </AppText>
      {contributions.length === 0 ? (
        <AppText size={13} color={colors.textMuted}>{t.no_data}</AppText>
      ) : (
        <View style={{ gap: 12 }}>
          {contributions.map((c) => (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconBadge name="PiggyBank" color={colors.purple} box={38} size={18} radius={12} />
              <AppText size={13} weight="500" color={colors.textSecondary} style={{ flex: 1 }}>
                {formatDateShort(c.date, lang)}
              </AppText>
              <AppText size={14} weight="700" color={colors.greenLight} mono>
                {formatMoney(c.amount, symbol, { explicitPlus: true })}
              </AppText>
            </View>
          ))}
        </View>
      )}

      {/* Top-up bottom sheet (spec 6.7.2 — sheet over the screen, no route) */}
      <BottomSheet visible={topupOpen} onClose={() => setTopupOpen(false)} title={t.goals_topup_title}>
        <View style={{ gap: 14 }}>
          <TextInput
            value={topupText}
            onChangeText={setTopupText}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            autoFocus
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
              paddingHorizontal: 16,
              paddingVertical: 14,
              color: colors.text,
              fontSize: 24,
              fontFamily: 'Inter_800ExtraBold',
            }}
          />
          <SelectField
            label={t.goals_write_off_account}
            valueLabel={topupAccount ? topupAccount.name : t.goals_without_account}
            placeholder={t.goals_without_account}
            icon={topupAccount?.icon ?? 'PiggyBank'}
            iconColor={topupAccount?.color ?? colors.purple}
            onPress={() => setAccountPickerOpen(true)}
          />
          <Button
            title={t.goals_topup}
            variant="purple"
            onPress={() => {
              submitTopup().catch(() => showToast(t.error, 'error'));
            }}
          />
        </View>
      </BottomSheet>

      <PickerSheet
        visible={accountPickerOpen}
        onClose={() => setAccountPickerOpen(false)}
        title={t.goals_write_off_account}
        options={[
          { id: '', label: t.goals_without_account, icon: 'CircleCheck', color: colors.textMuted },
          ...accounts.map((a) => ({
            id: a.id,
            label: a.name,
            sublabel: formatMoney(a.balance, currencySymbol(a.currency)),
            icon: a.icon,
            color: a.color,
          })),
        ]}
        selectedId={topupAccountId ?? ''}
        onSelect={(accId) => setTopupAccountId(accId === '' ? null : accId)}
      />

      <ConfirmModal
        visible={deleteOpen}
        title={t.goals_delete_q}
        message={contributions.length > 0 ? t.goals_delete_text : undefined}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          goalsRepo.delete(goal.id).then(() => {
            haptics.success();
            showToast(t.deleted);
            router.back();
          });
        }}
      />
    </Screen>
  );
}
