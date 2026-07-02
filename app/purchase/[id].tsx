import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SkeletonList } from '@/components/ui/Skeleton';
import { PurchaseForm } from '@/features/purchases/PurchaseForm';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { purchasesRepo } from '@/database/repositories/purchasesRepo';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatDateShort, todayISO } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { PurchaseStatus } from '@/types';

export default function PurchaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [editing, setEditing] = useState(false);
  const [asideOpen, setAsideOpen] = useState(false);
  const [asideText, setAsideText] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [boughtOpen, setBoughtOpen] = useState(false);
  const [expenseAccountId, setExpenseAccountId] = useState<string | null>(null);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);

  const { data } = useDbQuery(async () => {
    const [purchase, accounts] = await Promise.all([purchasesRepo.getById(id), accountsRepo.list(false)]);
    return { purchase, accounts };
  }, [id]);

  if (!data || !data.purchase) {
    return (
      <Screen>
        <View style={{ marginTop: 40 }}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    );
  }
  const { purchase, accounts } = data;

  if (editing) {
    return <PurchaseForm existing={purchase} key={purchase.id} />;
  }

  const progress = purchase.savedAmount / Math.max(1, purchase.cost);
  const active = purchase.status === 'planned' || purchase.status === 'in_progress';
  const expenseAccount = accounts.find((a) => a.id === expenseAccountId) ?? null;

  const statusLabel: Record<PurchaseStatus, string> = {
    planned: t.purchases_status_planned,
    in_progress: t.purchases_status_in_progress,
    completed: t.purchases_status_completed,
    cancelled: t.purchases_status_cancelled,
  };

  const markBought = async (createExpense: boolean) => {
    setBoughtOpen(false);
    if (createExpense) {
      const accId = expenseAccountId ?? accounts[0]?.id;
      if (accId) {
        const shopping = await categoriesRepo.findByName('Покупки', 'expense');
        await transactionsRepo.create({
          type: 'expense',
          amount: purchase.cost,
          accountId: accId,
          categoryId: shopping?.id ?? null,
          date: todayISO(),
          comment: purchase.title,
        });
      }
    }
    await purchasesRepo.setStatus(purchase.id, 'completed');
    haptics.success();
    showToast(t.purchases_status_completed);
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={purchase.title}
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
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View
            style={{
              backgroundColor: tint(purchase.status === 'completed' ? colors.green : colors.blue, 0.14),
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
            }}
          >
            <AppText size={11} weight="700" color={purchase.status === 'completed' ? colors.greenLight : colors.blueLight}>
              {statusLabel[purchase.status]}
            </AppText>
          </View>
          {purchase.purchaseDate ? (
            <AppText size={12} weight="600" color={colors.textMuted}>
              {formatDateShort(purchase.purchaseDate, lang)}
            </AppText>
          ) : null}
        </View>
        <AppText size={26} weight="800" mono>
          {formatMoney(purchase.savedAmount, symbol, { bare: true })}
          <AppText size={16} weight="700" color={colors.textMuted}> / {formatMoney(purchase.cost, symbol)}</AppText>
        </AppText>
        <View style={{ marginTop: 12 }}>
          <ProgressBar progress={progress} color={purchase.status === 'completed' ? colors.green : colors.blue} height={8} />
        </View>
        {purchase.comment ? (
          <AppText size={13} color={colors.textSecondary} style={{ marginTop: 14, lineHeight: 19 }}>
            {purchase.comment}
          </AppText>
        ) : null}
      </Card>

      {active ? (
        <View style={{ gap: 10, marginTop: 16 }}>
          <Button title={t.purchases_put_aside} onPress={() => setAsideOpen(true)} />
          <Button title={t.purchases_mark_bought} variant="green" onPress={() => setBoughtOpen(true)} />
          <Button
            title={t.purchases_status_cancelled}
            variant="ghost"
            onPress={() => {
              purchasesRepo.setStatus(purchase.id, 'cancelled').then(() => {
                haptics.medium();
                showToast(t.saved);
              });
            }}
          />
        </View>
      ) : (
        <Button
          title={t.purchases_status_planned}
          variant="ghost"
          style={{ marginTop: 16 }}
          onPress={() => {
            purchasesRepo.setStatus(purchase.id, purchase.savedAmount > 0 ? 'in_progress' : 'planned').then(() => {
              haptics.medium();
              showToast(t.saved);
            });
          }}
        />
      )}

      {/* Put-aside sheet (spec 6.8.3) */}
      <BottomSheet visible={asideOpen} onClose={() => setAsideOpen(false)} title={t.purchases_put_aside}>
        <View style={{ gap: 14 }}>
          <TextInput
            value={asideText}
            onChangeText={setAsideText}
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
            title={t.purchases_put_aside}
            onPress={() => {
              const amount = parseAmount(asideText) ?? 0;
              if (amount <= 0) {
                haptics.error();
                showToast(t.tx_amount_required, 'error');
                return;
              }
              setAsideOpen(false);
              setAsideText('');
              purchasesRepo.addSaved(purchase.id, amount).then(() => {
                haptics.success();
                showToast(t.saved);
              });
            }}
          />
        </View>
      </BottomSheet>

      {/* Mark bought: optional expense transaction (spec 6.8.3) */}
      <BottomSheet visible={boughtOpen} onClose={() => setBoughtOpen(false)} title={t.purchases_mark_bought}>
        <View style={{ gap: 14 }}>
          <AppText size={13} color={colors.textSecondary} style={{ lineHeight: 19 }}>
            {t.purchases_bought_expense_q}
          </AppText>
          <SelectField
            label={t.account}
            valueLabel={expenseAccount?.name ?? accounts[0]?.name ?? null}
            placeholder={t.tx_select_account}
            icon={expenseAccount?.icon ?? accounts[0]?.icon ?? 'CreditCard'}
            iconColor={expenseAccount?.color ?? accounts[0]?.color}
            onPress={() => setAccountPickerOpen(true)}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button
                title={t.cancel}
                variant="ghost"
                onPress={() => {
                  markBought(false).catch(() => showToast(t.error, 'error'));
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title={t.confirm}
                variant="green"
                onPress={() => {
                  markBought(true).catch(() => showToast(t.error, 'error'));
                }}
              />
            </View>
          </View>
        </View>
      </BottomSheet>

      <PickerSheet
        visible={accountPickerOpen}
        onClose={() => setAccountPickerOpen(false)}
        title={t.tx_select_account}
        options={accounts.map((a) => ({
          id: a.id,
          label: a.name,
          sublabel: formatMoney(a.balance, currencySymbol(a.currency)),
          icon: a.icon,
          color: a.color,
        }))}
        selectedId={expenseAccountId ?? accounts[0]?.id}
        onSelect={setExpenseAccountId}
      />

      <ConfirmModal
        visible={deleteOpen}
        title={t.purchases_delete_q}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          purchasesRepo.delete(purchase.id).then(() => {
            haptics.success();
            showToast(t.deleted);
            router.back();
          });
        }}
      />
    </Screen>
  );
}
