import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { PrioritySelector } from '@/components/ui/PrioritySelector';
import { radii } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { purchasesRepo } from '@/database/repositories/purchasesRepo';
import { parseAmount } from '@/utils/money';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { BigPurchase, Priority } from '@/types';

export function PurchaseForm({ existing }: { existing?: BigPurchase }) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [costText, setCostText] = useState(existing ? String(existing.cost / 100) : '');
  const [initialText, setInitialText] = useState('');
  const [purchaseDate, setPurchaseDate] = useState<string>(existing?.purchaseDate ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'medium');
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [costError, setCostError] = useState<string | undefined>();

  const titleSchema = z.string().trim().min(1, t.v_required).max(40, t.v_max_len(40));

  const submit = async () => {
    const parsedTitle = titleSchema.safeParse(title);
    if (!parsedTitle.success) {
      haptics.error();
      setTitleError(parsedTitle.error.issues[0]?.message);
      return;
    }
    const cost = parseAmount(costText) ?? 0;
    if (cost <= 0) {
      haptics.error();
      setCostError(t.v_positive);
      return;
    }
    const input = {
      title: parsedTitle.data,
      cost,
      purchaseDate: purchaseDate || null,
      priority,
      comment: comment.trim() || null,
    };
    if (existing) {
      await purchasesRepo.update(existing.id, input);
    } else {
      await purchasesRepo.create(input, Math.max(0, parseAmount(initialText) ?? 0));
    }
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader title={existing ? t.edit : t.purchases_new} />

      <View style={{ gap: 18 }}>
        <Input
          label={t.title_field}
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            setTitleError(undefined);
          }}
          error={titleError}
          maxLength={40}
          placeholder="—"
        />

        <Input
          label={t.purchases_cost}
          value={costText}
          onChangeText={(v) => {
            setCostText(v);
            setCostError(undefined);
          }}
          error={costError}
          keyboardType="numeric"
          placeholder="0"
          style={{ fontSize: 22, fontFamily: 'Inter_800ExtraBold' }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <DateField
              label={t.purchases_date_plan}
              value={purchaseDate}
              onChange={setPurchaseDate}
              minimumDate={new Date()}
              chips={false}
              clearable
              onClear={() => setPurchaseDate('')}
              placeholder={t.goals_no_date}
            />
          </View>
          {!existing ? (
            <View style={{ flex: 1 }}>
              <Input
                label={t.purchases_saved_start}
                value={initialText}
                onChangeText={setInitialText}
                keyboardType="numeric"
                placeholder="0"
              />
            </View>
          ) : null}
        </View>

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.priority.toUpperCase()}
          </AppText>
          <PrioritySelector value={priority} onChange={setPriority} color={colors.blue} />
        </View>

        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder={t.comment_optional}
          placeholderTextColor={colors.textMuted}
          maxLength={200}
          multiline
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            color: colors.text,
            fontSize: 13,
            fontFamily: 'Inter_500Medium',
            minHeight: 64,
            textAlignVertical: 'top',
          }}
        />

        <Button
          title={existing ? t.save : t.purchases_create}
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>
    </Screen>
  );
}
