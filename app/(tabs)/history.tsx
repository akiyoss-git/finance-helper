import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { FAB } from '@/components/ui/FAB';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { SelectField } from '@/components/ui/SelectField';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TransactionRow } from '@/components/ui/TransactionRow';
import { AddActionSheet } from '@/components/AddActionSheet';
import { Button } from '@/components/ui/Button';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useDbQuery } from '@/hooks/useDbQuery';
import { useDebounced } from '@/hooks/useDebounced';
import { transactionsRepo, HistoryFilter } from '@/database/repositories/transactionsRepo';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { accountsRepo } from '@/database/repositories/accountsRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { formatMonthKey, monthKeyOf } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { TransactionListItem, TransactionType } from '@/types';

type Row =
  | { kind: 'header'; key: string; label: string; total: number }
  | { kind: 'tx'; key: string; tx: TransactionListItem };

const PAGE = 200;

export default function HistoryScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currency = useSettings((s) => s.currency);
  const symbol = currencySymbol(currency);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const [typeFilter, setTypeFilter] = useState<TransactionType | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [sort, setSort] = useState<'date' | 'amount'>('date');
  const [limit, setLimit] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const filter: HistoryFilter = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      type: typeFilter,
      categoryId,
      accountId,
      sort,
      limit,
      offset: 0,
    }),
    [debouncedSearch, typeFilter, categoryId, accountId, sort, limit],
  );

  const { data: txs, loading } = useDbQuery(() => transactionsRepo.list(filter), [filter]);
  const { data: categories } = useDbQuery(() => categoriesRepo.list(undefined, true));
  const { data: accounts } = useDbQuery(() => accountsRepo.list(true));

  const rows = useMemo<Row[]>(() => {
    if (!txs) return [];
    if (sort === 'amount') {
      return txs.map((tx) => ({ kind: 'tx' as const, key: tx.id, tx }));
    }
    const out: Row[] = [];
    let currentMonth = '';
    let monthTotal = 0;
    // Pre-compute month expense totals
    const totals = new Map<string, number>();
    for (const tx of txs) {
      const mk = monthKeyOf(tx.date);
      if (tx.type === 'expense') totals.set(mk, (totals.get(mk) ?? 0) - tx.amount);
      else if (tx.type === 'income') totals.set(mk, (totals.get(mk) ?? 0) + tx.amount);
    }
    for (const tx of txs) {
      const mk = monthKeyOf(tx.date);
      if (mk !== currentMonth) {
        currentMonth = mk;
        monthTotal = totals.get(mk) ?? 0;
        out.push({
          kind: 'header',
          key: `h-${mk}`,
          label: formatMonthKey(mk, lang, true).toUpperCase(),
          total: monthTotal,
        });
      }
      out.push({ kind: 'tx', key: tx.id, tx });
    }
    return out;
  }, [txs, sort, lang]);

  const hasActiveFilters = typeFilter !== null || categoryId !== null || accountId !== null || sort !== 'date';

  const renderActions = (tx: TransactionListItem) => (
    <View style={{ flexDirection: 'row', borderRadius: radii.md, overflow: 'hidden', marginLeft: 8 }}>
      <Pressable
        onPress={() => router.push(`/transaction/${tx.id}` as never)}
        style={{ width: 60, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="Pencil" size={20} color="#FFFFFF" />
      </Pressable>
      <Pressable
        onPress={() => {
          haptics.warning();
          setDeleteId(tx.id);
        }}
        style={{ width: 60, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="Trash2" size={20} color="#FFFFFF" />
      </Pressable>
    </View>
  );

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === 'header') {
      return (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 18, paddingBottom: 10 }}>
          <AppText size={13} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5 }}>
            {item.label}
          </AppText>
          <AppText size={13} weight="600" color={item.total < 0 ? colors.redLight : colors.greenLight} mono>
            {formatMoney(item.total, symbol, { explicitPlus: true })}
          </AppText>
        </View>
      );
    }
    return (
      <ReanimatedSwipeable renderRightActions={() => renderActions(item.tx)} overshootRight={false} friction={2}>
        <View style={{ backgroundColor: colors.background, paddingVertical: 8 }}>
          <TransactionRow tx={item.tx} onPress={() => router.push(`/transaction/${item.tx.id}` as never)} />
        </View>
      </ReanimatedSwipeable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
          <AppText size={24} weight="800">{t.history_title}</AppText>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              backgroundColor: hasActiveFilters ? colors.blue : colors.surface,
              borderWidth: 1,
              borderColor: hasActiveFilters ? colors.blue : colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="SlidersHorizontal" size={19} color={hasActiveFilters ? '#FFFFFF' : colors.textSecondary} />
          </Pressable>
        </View>

        {/* Search */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 15,
            paddingHorizontal: 14,
            marginTop: 14,
          }}
        >
          <Icon name="Search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t.history_search}
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, paddingVertical: 11, color: colors.text, fontSize: 14, fontFamily: 'Inter_500Medium' }}
          />
          {search ? (
            <Pressable hitSlop={8} onPress={() => setSearch('')}>
              <Icon name="X" size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Type chips */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {([
            [null, t.all],
            ['income', t.history_incomes],
            ['expense', t.history_expenses],
            ['transfer', t.history_transfers],
          ] as const).map(([value, label]) => {
            const active = typeFilter === value;
            return (
              <Pressable
                key={label}
                onPress={() => {
                  haptics.selection();
                  setTypeFilter(value);
                  setLimit(PAGE);
                }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 11,
                  backgroundColor: active ? colors.blue : colors.surface,
                  borderWidth: 1,
                  borderColor: active ? colors.blue : colors.border,
                }}
              >
                <AppText size={13} weight="600" color={active ? '#FFFFFF' : colors.textSecondary}>
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading && !txs ? (
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <SkeletonList rows={7} />
        </View>
      ) : rows.length === 0 ? (
        <EmptyState icon="Search" title={t.history_empty} />
      ) : (
        <FlashList
          data={rows}
          keyExtractor={(item) => item.key}
          renderItem={renderRow}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 + insets.bottom }}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (txs && txs.length >= limit) setLimit((l) => l + PAGE);
          }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FAB onPress={() => setAddOpen(true)} bottom={24} />
      <AddActionSheet visible={addOpen} onClose={() => setAddOpen(false)} />

      {/* Filters sheet */}
      <BottomSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title={t.history_filters}>
        <View style={{ gap: 16 }}>
          <SelectField
            label={t.category}
            valueLabel={categories?.find((c) => c.id === categoryId)?.name ?? null}
            placeholder={t.all}
            icon={categories?.find((c) => c.id === categoryId)?.icon ?? null}
            iconColor={categories?.find((c) => c.id === categoryId)?.color}
            onPress={() => setCategoryPickerOpen(true)}
          />
          <SelectField
            label={t.account}
            valueLabel={accounts?.find((a) => a.id === accountId)?.name ?? null}
            placeholder={t.all}
            icon={accounts?.find((a) => a.id === accountId)?.icon ?? null}
            iconColor={accounts?.find((a) => a.id === accountId)?.color}
            onPress={() => setAccountPickerOpen(true)}
          />
          <View>
            <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
              {t.history_sort_date.toUpperCase()} / {t.history_sort_amount.toUpperCase()}
            </AppText>
            <SegmentedControl<'date' | 'amount'>
              options={[
                { value: 'date', label: t.history_sort_date },
                { value: 'amount', label: t.history_sort_amount },
              ]}
              value={sort}
              onChange={setSort}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button
                title={t.history_reset}
                variant="ghost"
                onPress={() => {
                  setCategoryId(null);
                  setAccountId(null);
                  setTypeFilter(null);
                  setSort('date');
                  setLimit(PAGE);
                  setFiltersOpen(false);
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button title={t.history_apply} onPress={() => setFiltersOpen(false)} />
            </View>
          </View>
        </View>
      </BottomSheet>

      <PickerSheet
        visible={categoryPickerOpen}
        onClose={() => setCategoryPickerOpen(false)}
        title={t.category}
        options={(categories ?? []).map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color }))}
        selectedId={categoryId}
        onSelect={(id) => {
          setCategoryId(id === categoryId ? null : id);
          setLimit(PAGE);
        }}
      />
      <PickerSheet
        visible={accountPickerOpen}
        onClose={() => setAccountPickerOpen(false)}
        title={t.account}
        options={(accounts ?? []).map((a) => ({ id: a.id, label: a.name, icon: a.icon, color: a.color }))}
        selectedId={accountId}
        onSelect={(id) => {
          setAccountId(id === accountId ? null : id);
          setLimit(PAGE);
        }}
      />

      <ConfirmModal
        visible={deleteId !== null}
        title={t.history_delete_q}
        message={t.history_delete_text}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const id = deleteId;
          setDeleteId(null);
          if (id) {
            transactionsRepo.delete(id).then(() => {
              haptics.success();
              showToast(t.deleted);
            });
          }
        }}
      />
    </View>
  );
}
