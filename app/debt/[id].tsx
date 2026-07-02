import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon, IconBadge } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SkeletonList } from '@/components/ui/Skeleton';
import { DebtForm } from '@/features/debts/DebtForm';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { debtsRepo } from '@/database/repositories/debtsRepo';
import { rescheduleNotifications } from '@/services/notifications';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

export default function DebtDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [editing, setEditing] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [payText, setPayText] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data } = useDbQuery(async () => {
    const [debt, payments] = await Promise.all([debtsRepo.getById(id), debtsRepo.payments(id)]);
    return { debt, payments };
  }, [id]);

  if (!data || !data.debt) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  const { debt, payments } = data;

  if (editing) {
    return <DebtForm existing={debt} key={debt.id} />;
  }

  const paid = debt.amount - debt.remainingAmount;
  const isOwedToMe = debt.direction === 'owed_to_me';

  const submitPay = async () => {
    const amount = parseAmount(payText) ?? 0;
    if (amount <= 0) {
      haptics.error();
      showToast(t.tx_amount_required, 'error');
      return;
    }
    if (amount > debt.remainingAmount) {
      haptics.error();
      showToast(t.v_le_remaining, 'error');
      return;
    }
    setPayOpen(false);
    setPayText('');
    const closed = await debtsRepo.pay(debt.id, amount, todayISO());
    rescheduleNotifications().catch(() => undefined);
    haptics.success();
    showToast(closed ? t.debts_status_closed : t.saved);
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={debt.counterparty}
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

      <Card radius={radii.xl}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <IconBadge
            name={isOwedToMe ? 'ArrowDownLeft' : 'ArrowUpRight'}
            color={isOwedToMe ? colors.green : colors.red}
            box={44}
            size={21}
          />
          <View style={{ flex: 1 }}>
            <AppText size={13} weight="600" color={colors.textSecondary}>
              {isOwedToMe ? t.debts_owed_to_me : t.debts_i_owe}
            </AppText>
            <AppText size={12} color={colors.textMuted} style={{ marginTop: 1 }}>
              {formatDateShort(debt.date, lang)}
              {debt.dueDate ? ` → ${formatDateShort(debt.dueDate, lang)}` : ''}
            </AppText>
          </View>
          <View
            style={{
              backgroundColor: tint(debt.status === 'closed' ? colors.green : colors.orange, 0.14),
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
            }}
          >
            <AppText size={11} weight="700" color={debt.status === 'closed' ? colors.greenLight : colors.orange}>
              {debt.status === 'closed' ? t.debts_status_closed : debt.status === 'partial' ? t.debts_status_partial : t.debts_status_active}
            </AppText>
          </View>
        </View>

        <AppText size={12} color={colors.textMuted}>{t.debts_left}</AppText>
        <AppText size={28} weight="800" mono style={{ marginTop: 2 }}>
          {formatMoney(debt.remainingAmount, symbol)}
          <AppText size={15} weight="700" color={colors.textMuted}> / {formatMoney(debt.amount, symbol)}</AppText>
        </AppText>
        <View style={{ marginTop: 12 }}>
          <ProgressBar progress={debt.amount > 0 ? paid / debt.amount : 0} color={colors.green} height={8} />
        </View>
        {debt.comment ? (
          <AppText size={13} color={colors.textSecondary} style={{ marginTop: 14, lineHeight: 19 }}>
            {debt.comment}
          </AppText>
        ) : null}
      </Card>

      {debt.status !== 'closed' ? (
        <Button title={t.debts_repay} variant="green" onPress={() => setPayOpen(true)} style={{ marginTop: 16 }} />
      ) : null}

      {/* Payment history */}
      <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginTop: 24, marginBottom: 12 }}>
        {t.debts_payments.toUpperCase()}
      </AppText>
      {payments.length === 0 ? (
        <AppText size={13} color={colors.textMuted}>{t.no_data}</AppText>
      ) : (
        <View style={{ gap: 12 }}>
          {payments.map((p) => (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconBadge name="Check" color={colors.green} box={38} size={18} radius={12} />
              <AppText size={13} weight="500" color={colors.textSecondary} style={{ flex: 1 }}>
                {formatDateShort(p.date, lang)}
              </AppText>
              <AppText size={14} weight="700" color={colors.greenLight} mono>
                {formatMoney(p.amount, symbol, { explicitPlus: true })}
              </AppText>
            </View>
          ))}
        </View>
      )}

      {/* Repay sheet (spec 6.10.3) */}
      <BottomSheet visible={payOpen} onClose={() => setPayOpen(false)} title={t.debts_repay_title}>
        <View style={{ gap: 14 }}>
          <AppText size={13} color={colors.textSecondary}>
            {t.debts_left}: <AppText size={13} weight="700" mono>{formatMoney(debt.remainingAmount, symbol)}</AppText>
          </AppText>
          <TextInput
            value={payText}
            onChangeText={setPayText}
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
          <Button
            title={t.debts_repay}
            variant="green"
            onPress={() => {
              submitPay().catch(() => showToast(t.error, 'error'));
            }}
          />
        </View>
      </BottomSheet>

      <ConfirmModal
        visible={deleteOpen}
        title={t.debts_delete_q}
        message={payments.length > 0 ? t.debts_delete_partial_text : undefined}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          debtsRepo.delete(debt.id).then(() => {
            rescheduleNotifications().catch(() => undefined);
            haptics.success();
            showToast(t.deleted);
            router.back();
          });
        }}
      />
    </Screen>
  );
}
