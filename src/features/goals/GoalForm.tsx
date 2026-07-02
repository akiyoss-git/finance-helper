import React, { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { z } from 'zod';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { PrioritySelector } from '@/components/ui/PrioritySelector';
import { radii, tint } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { goalsRepo } from '@/database/repositories/goalsRepo';
import { parseAmount } from '@/utils/money';
import { parseISODate } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';
import type { Goal, Priority } from '@/types';

export function GoalForm({ existing }: { existing?: Goal }) {
  const { colors } = useTheme();
  const { t } = useT();
  const router = useRouter();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [targetText, setTargetText] = useState(existing ? String(existing.targetAmount / 100) : '');
  const [initialText, setInitialText] = useState('');
  const [targetDate, setTargetDate] = useState<string>(existing?.targetDate ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'medium');
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(existing?.photoUri ?? null);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [targetError, setTargetError] = useState<string | undefined>();

  const titleSchema = z.string().trim().min(1, t.v_required).max(40, t.v_max_len(40));

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [16, 9],
    });
    const asset = result.assets?.[0];
    if (!result.canceled && asset) setPhotoUri(asset.uri);
  };

  const submit = async () => {
    const parsedTitle = titleSchema.safeParse(title);
    if (!parsedTitle.success) {
      haptics.error();
      setTitleError(parsedTitle.error.issues[0]?.message);
      return;
    }
    const target = parseAmount(targetText) ?? 0;
    if (target <= 0) {
      haptics.error();
      setTargetError(t.v_positive);
      return;
    }
    const initial = parseAmount(initialText) ?? 0;
    const input = {
      title: parsedTitle.data,
      targetAmount: target,
      targetDate: targetDate || null,
      priority,
      comment: comment.trim() || null,
      photoUri,
    };
    if (existing) {
      await goalsRepo.update(existing.id, input);
    } else {
      await goalsRepo.create(input, Math.max(0, initial));
    }
    haptics.success();
    showToast(t.saved);
    router.back();
  };

  return (
    <Screen bottomInset={40}>
      <ScreenHeader title={existing ? t.edit : t.goals_new} />

      <View style={{ gap: 18 }}>
        {/* Photo picker (design 4a) */}
        <Pressable
          onPress={() => {
            pickPhoto().catch(() => undefined);
          }}
          style={{
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: tint(colors.purple, 0.4),
            borderRadius: radii.lg,
            height: 96,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            backgroundColor: tint(colors.purple, 0.05),
            overflow: 'hidden',
          }}
        >
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
          ) : (
            <>
              <Icon name="Camera" size={24} color={colors.purple} />
              <AppText size={13} weight="600" color={colors.purple}>{t.goals_add_photo}</AppText>
            </>
          )}
        </Pressable>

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
          accentColor={colors.purple}
        />

        <Input
          label={t.goals_target_amount}
          value={targetText}
          onChangeText={(v) => {
            setTargetText(v);
            setTargetError(undefined);
          }}
          error={targetError}
          keyboardType="numeric"
          placeholder="0"
          accentColor={colors.purple}
          style={{ fontSize: 22, fontFamily: 'Inter_800ExtraBold' }}
        />

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <DateField
              label={t.goals_target_date}
              value={targetDate}
              onChange={setTargetDate}
              accentColor={colors.purple}
              minimumDate={new Date()}
              chips={false}
              clearable
              onClear={() => setTargetDate('')}
              placeholder={t.goals_no_date}
            />
          </View>
          {!existing ? (
            <View style={{ flex: 1 }}>
              <Input
                label={t.goals_first_deposit}
                value={initialText}
                onChangeText={setInitialText}
                keyboardType="numeric"
                placeholder="0"
                accentColor={colors.purple}
              />
            </View>
          ) : null}
        </View>

        <View>
          <AppText size={12} weight="700" color={colors.textSecondary} style={{ letterSpacing: 0.5, marginBottom: 10 }}>
            {t.priority.toUpperCase()}
          </AppText>
          <PrioritySelector value={priority} onChange={setPriority} />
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
          title={existing ? t.save : t.goals_create}
          variant="purple"
          onPress={() => {
            submit().catch(() => showToast(t.error, 'error'));
          }}
        />
      </View>
    </Screen>
  );
}
