import React, { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ColorSwatches } from '@/components/ui/ColorSwatches';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { formatMoney, parseAmount } from '@/utils/money';
import { ACCOUNT_TYPE_COLORS, ACCOUNT_TYPE_ICONS, CURRENCIES, currencySymbol } from '@/constants';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { AccountType, AccountWithBalance } from '@/types';

const ACCOUNT_TYPES: AccountType[] = ['cash', 'card', 'deposit', 'credit', 'ewallet'];

export function AccountForm({ existing }: { existing?: AccountWithBalance }) {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const defaultCurrency = useSettings((s) => s.currency);

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AccountType>(existing?.type ?? 'card');
  const [balanceText, setBalanceText] = useState(existing ? String(existing.initialBalance / 100) : '');
  const [creditLimitText, setCreditLimitText] = useState(
    existing?.creditLimit ? String(existing.creditLimit / 100) : '',
  );
  const [currency, setCurrency] = useState(existing?.currency ?? defaultCurrency);
  const [color, setColor] = useState(existing?.color ?? '#3B82F6');
  const [includeInTotal, setIncludeInTotal] = useState(existing?.includeInTotal ?? true);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [txCount, setTxCount] = useState<number | null>(null);

  React.useEffect(() => {
    if (existing) accountsRepo.transactionCount(existing.id).then(setTxCount);
  }, [existing]);

  const nameSchema = z.string().trim().min(1, t.v_required).max(40, t.v_max_len(40));

  const typeLabel = (accType: AccountType) =>
    ({
      cash: t.accounts_type_cash,
      card: t.accounts_type_card,
      deposit: t.accounts_type_deposit,
      credit: t.accounts_type_credit,
      ewallet: t.accounts_type_ewallet,
    })[accType];

  const submit = async () => {
    const parsedName = nameSchema.safeParse(name);
    if (!parsedName.success) {
      haptics.error();
      setNameError(parsedName.error.issues[0]?.message);
      return;
    }
    const input = {
      name: parsedName.data,
      type,
      currency,
      initialBalance: parseAmount(balanceText) ?? 0,
      color,
      icon: ACCOUNT_TYPE_ICONS[type],
      creditLimit: type === 'credit' ? (parseAmount(creditLimitText) ?? null) : null,
      includeInTotal,
    };
    if (existing) {
      await accountsRepo.update(existing.id, input);
    } else {
      await accountsRepo.create(input);
    }
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={existing ? existing.name : t.accounts_new}
        right={
          existing ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => router.push(`/account/transfer?from=${existing.id}` as never)}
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
                <Icon name="ArrowLeftRight" size={17} color={colors.blue} />
              </Pressable>
              <Pressable
                onPress={() => {
                  if (txCount !== null && txCount > 0) setArchiveOpen(true);
                  else setDeleteOpen(true);
                }}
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
                <Icon name={existing.isArchived ? 'Undo2' : 'Trash2'} size={17} color={existing.isArchived ? colors.green : colors.red} />
              </Pressable>
            </View>
          ) : undefined
        }
      />

      {existing ? (
        <View
          style={{
            borderRadius: radii.lg,
            padding: 16,
            marginBottom: 18,
            backgroundColor: tint(color, 0.12),
            borderWidth: 1,
            borderColor: tint(color, 0.3),
          }}
        >
          <AppText size={12} color={colors.textSecondary}>{t.stats_balance}</AppText>
          <AppText size={26} weight="800" mono style={{ marginTop: 4 }}>
            {formatMoney(existing.balance, currencySymbol(existing.currency))}
          </AppText>
          {existing.type === 'credit' && existing.creditLimit ? (
            <AppText size={12} color={colors.textMuted} style={{ marginTop: 4 }} mono>
              {t.accounts_credit_limit}: {formatMoney(existing.creditLimit, currencySymbol(existing.currency))}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 18 }}>
        <Input
          label={t.title_field}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setNameError(undefined);
          }}
          error={nameError}
          placeholder="—"
          maxLength={40}
        />

        {/* Account type grid (design 3b) */}
        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.accounts_type}
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ACCOUNT_TYPES.map((accType) => {
              const active = accType === type;
              const accColor = ACCOUNT_TYPE_COLORS[accType];
              return (
                <Pressable
                  key={accType}
                  onPress={() => {
                    haptics.selection();
                    setType(accType);
                  }}
                  style={{
                    width: '31%',
                    flexGrow: 1,
                    alignItems: 'center',
                    gap: 7,
                    paddingVertical: 14,
                    borderRadius: radii.md,
                    backgroundColor: active ? tint(accColor, 0.16) : colors.surface,
                    borderWidth: active ? 1.5 : 1,
                    borderColor: active ? accColor : colors.border,
                  }}
                >
                  <Icon name={ACCOUNT_TYPE_ICONS[accType]} size={21} color={accColor} />
                  <AppText size={12} weight={active ? '700' : '600'} color={active ? colors.text : colors.textSecondary}>
                    {typeLabel(accType)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Initial balance + currency */}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Input
              label={t.accounts_initial_balance}
              value={balanceText}
              onChangeText={setBalanceText}
              keyboardType="numeric"
              placeholder="0"
              style={{ fontSize: 20, fontFamily: 'Inter_700Bold' }}
            />
          </View>
          <Pressable
            onPress={() => setCurrencyOpen(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radii.md,
              paddingHorizontal: 16,
              paddingVertical: 15,
            }}
          >
            <AppText size={15} weight="700">{currencySymbol(currency)}</AppText>
            <Icon name="ChevronDown" size={15} color={colors.textMuted} />
          </Pressable>
        </View>

        {type === 'credit' ? (
          <Input
            label={t.accounts_credit_limit}
            value={creditLimitText}
            onChangeText={setCreditLimitText}
            keyboardType="numeric"
            placeholder="0"
          />
        ) : null}

        {/* Card color */}
        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.accounts_card_color}
          </AppText>
          <ColorSwatches value={color} onChange={setColor} />
        </View>

        {/* Include in total */}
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
            paddingVertical: 8,
          }}
        >
          <AppText size={13} weight="600">{t.accounts_include_total}</AppText>
          <Switch
            value={includeInTotal}
            onValueChange={setIncludeInTotal}
            trackColor={{ false: colors.surfaceAlt, true: colors.blue }}
            thumbColor="#FFFFFF"
          />
        </View>

        <Button
          title={existing ? t.save : t.accounts_create}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
          style={{ marginTop: 4 }}
        />
      </View>

      <PickerSheet
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        title={t.accounts_currency}
        options={CURRENCIES.map((c) => ({
          id: c.code,
          label: `${lang === 'ru' ? c.nameRu : c.nameEn} · ${c.symbol}`,
          icon: 'Coins',
          color: colors.green,
        }))}
        selectedId={currency}
        onSelect={setCurrency}
      />

      {/* Archive (has transactions) */}
      <ConfirmModal
        visible={archiveOpen}
        title={existing?.isArchived ? t.restore : t.accounts_archive_q}
        message={existing?.isArchived ? undefined : `${t.accounts_has_ops} ${t.accounts_archive_text}`}
        confirmLabel={existing?.isArchived ? t.restore : t.archive}
        cancelLabel={t.cancel}
        icon="Landmark"
        onCancel={() => setArchiveOpen(false)}
        onConfirm={() => {
          setArchiveOpen(false);
          if (existing) {
            accountsRepo.setArchived(existing.id, !existing.isArchived).then(() => {
              haptics.success();
              showToast(t.saved);
              router.back();
            });
          }
        }}
      />
      {/* Full delete (no transactions) */}
      <ConfirmModal
        visible={deleteOpen}
        title={t.accounts_delete_q}
        message={t.accounts_delete_text}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          if (existing) {
            accountsRepo.deleteIfEmpty(existing.id).then((deleted) => {
              if (deleted) {
                haptics.success();
                showToast(t.deleted);
                router.back();
              } else {
                setArchiveOpen(true);
              }
            });
          }
        }}
      />
    </Screen>
  );
}
