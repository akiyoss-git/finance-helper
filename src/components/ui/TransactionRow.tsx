import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { IconBadge } from './Icon';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { formatMoney } from '@/utils/money';
import { formatRelativeDay } from '@/utils/dates';
import { currencySymbol } from '@/constants';
import { useSettings } from '@/store/settings';
import type { TransactionListItem } from '@/types';

export interface TransactionRowProps {
  tx: TransactionListItem;
  onPress?: () => void;
  showDate?: boolean;
}

/** Design list row: tinted icon badge, title/subtitle, signed amount. */
export function TransactionRow({ tx, onPress, showDate = true }: TransactionRowProps) {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const isTransfer = tx.type === 'transfer';
  const icon = isTransfer ? 'ArrowLeftRight' : (tx.categoryIcon ?? 'Ellipsis');
  const iconColor = isTransfer ? colors.blue : (tx.categoryColor ?? colors.textMuted);
  const title = isTransfer
    ? t.tx_transfer_label
    : (tx.comment && tx.comment.length > 0 ? tx.comment : (tx.categoryName ?? '—'));
  const subtitle = isTransfer
    ? `${tx.accountName} → ${tx.toAccountName ?? ''}`
    : `${tx.categoryName ?? '—'} · ${tx.accountName}`;
  const amountColor = tx.type === 'income' ? colors.greenLight : tx.type === 'expense' ? colors.redLight : colors.text;
  const amountText =
    tx.type === 'income'
      ? formatMoney(tx.amount, symbol, { explicitPlus: true })
      : tx.type === 'expense'
        ? formatMoney(-tx.amount, symbol)
        : formatMoney(tx.amount, symbol);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed && onPress ? 0.7 : 1 })}
    >
      <IconBadge name={icon} color={iconColor} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText size={14} weight="600" numberOfLines={1}>{title}</AppText>
        <AppText size={12} color={colors.textMuted} style={{ marginTop: 1 }} numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText size={14} weight="700" color={amountColor} mono>
          {amountText}
        </AppText>
        {showDate ? (
          <AppText size={11} color={colors.textMuted} style={{ marginTop: 1 }}>
            {formatRelativeDay(tx.date, lang)}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}
