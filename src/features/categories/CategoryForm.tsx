import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ColorSwatches } from '@/components/ui/ColorSwatches';
import { IconPickerGrid } from '@/components/ui/IconPickerGrid';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Icon } from '@/components/ui/Icon';
import { Pressable } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { categoriesRepo } from '@/database/repositories/categoriesRepo';
import { parseAmount } from '@/utils/money';
import { CATEGORY_ICON_CHOICES } from '@/constants';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { Category, CategoryType } from '@/types';

export function CategoryForm({ existing, initialType }: { existing?: Category; initialType?: CategoryType }) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<CategoryType>(existing?.type ?? initialType ?? 'expense');
  const [icon, setIcon] = useState(existing?.icon ?? 'ShoppingCart');
  const [color, setColor] = useState(existing?.color ?? '#3B82F6');
  const [limitText, setLimitText] = useState(existing?.budgetLimit ? String(existing.budgetLimit / 100) : '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [usageCount, setUsageCount] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [hideOpen, setHideOpen] = useState(false);

  React.useEffect(() => {
    if (existing) categoriesRepo.usageCount(existing.id).then(setUsageCount);
  }, [existing]);

  const typeLocked = existing !== undefined && (usageCount ?? 0) > 0;
  const nameSchema = z.string().trim().min(1, t.v_required).max(30, t.v_max_len(30));

  const submit = async () => {
    const parsedName = nameSchema.safeParse(name);
    if (!parsedName.success) {
      haptics.error();
      setNameError(parsedName.error.issues[0]?.message);
      return;
    }
    const limit = type === 'expense' ? parseAmount(limitText) : null;
    const input = {
      name: parsedName.data,
      type,
      icon,
      color,
      budgetLimit: limit && limit > 0 ? limit : null,
    };
    if (existing) {
      await categoriesRepo.update(existing.id, input);
    } else {
      await categoriesRepo.create(input);
    }
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  const requestDelete = () => {
    if (!existing) return;
    if (!existing.isCustom || (usageCount ?? 0) > 0) setHideOpen(true);
    else setDeleteOpen(true);
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader
        title={existing ? existing.name : t.categories_new}
        right={
          existing ? (
            <Pressable
              onPress={existing.isArchived ? () => {
                categoriesRepo.setArchived(existing.id, false).then(() => {
                  haptics.success();
                  showToast(t.saved);
                  router.back();
                });
              } : requestDelete}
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
          ) : undefined
        }
      />

      <View style={{ gap: 18 }}>
        <Input
          label={t.title_field}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setNameError(undefined);
          }}
          error={nameError}
          maxLength={30}
          placeholder="—"
          accentColor={color}
        />

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 8 }}>
            {t.categories_type.toUpperCase()}
          </AppText>
          <SegmentedControl<CategoryType>
            options={[
              { value: 'expense', label: t.tx_expense, color: colors.red },
              { value: 'income', label: t.tx_income, color: colors.green },
            ]}
            value={type}
            onChange={typeLocked ? () => showToast(t.categories_type_locked, 'info') : setType}
          />
          {typeLocked ? (
            <AppText size={11} color={colors.textMuted} style={{ marginTop: 6 }}>
              {t.categories_type_locked}
            </AppText>
          ) : null}
        </View>

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.categories_icon}
          </AppText>
          <IconPickerGrid choices={CATEGORY_ICON_CHOICES} value={icon} onChange={setIcon} color={color} />
        </View>

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.categories_color}
          </AppText>
          <ColorSwatches value={color} onChange={setColor} />
        </View>

        {type === 'expense' ? (
          <Input
            label={t.categories_budget_limit}
            value={limitText}
            onChangeText={setLimitText}
            keyboardType="numeric"
            placeholder="0"
          />
        ) : null}

        <Button
          title={existing ? t.save : t.categories_create}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>

      {/* Hide (default or in-use category) */}
      <ConfirmModal
        visible={hideOpen}
        title={t.categories_hide_q}
        message={`${(usageCount ?? 0) > 0 ? `${t.categories_in_use} ` : ''}${t.categories_hide_text}`}
        confirmLabel={t.hide}
        cancelLabel={t.cancel}
        icon="EyeOff"
        onCancel={() => setHideOpen(false)}
        onConfirm={() => {
          setHideOpen(false);
          if (existing) {
            categoriesRepo.setArchived(existing.id, true).then(() => {
              haptics.success();
              showToast(t.saved);
              router.back();
            });
          }
        }}
      />
      {/* Full delete (custom, unused) */}
      <ConfirmModal
        visible={deleteOpen}
        title={t.categories_delete_q}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          setDeleteOpen(false);
          if (existing) {
            categoriesRepo.deleteIfUnused(existing.id).then((deleted) => {
              if (deleted) {
                haptics.success();
                showToast(t.deleted);
                router.back();
              } else {
                setHideOpen(true);
              }
            });
          }
        }}
      />
    </Screen>
  );
}
