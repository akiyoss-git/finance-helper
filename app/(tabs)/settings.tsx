import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { Screen } from '@/components/ui/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { SettingsGroup, SettingsRow, SectionLabel } from '@/components/ui/SettingsRow';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { useSettings, ThemeMode } from '@/store/settings';
import { maintenanceRepo } from '@/database/repositories/maintenanceRepo';
import { exportCSV, exportJSON, pickImportFile, applyImport, ImportPreview } from '@/services/exportImport';
import { rescheduleNotifications } from '@/services/notifications';
import { CURRENCIES } from '@/constants';
import type { FontSizeSetting } from '@/theme/tokens';
import type { Lang } from '@/utils/dates';
import { haptics } from '@/hooks/useHaptics';
import { showToast } from '@/store/toast';

type SheetKind = 'theme' | 'language' | 'currency' | 'font' | null;

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useT();
  const router = useRouter();
  const settings = useSettings();

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);

  const themeLabel =
    settings.themeMode === 'dark' ? t.settings_theme_dark : settings.themeMode === 'light' ? t.settings_theme_light : t.settings_theme_system;
  const fontLabels: Record<FontSizeSetting, string> = {
    S: t.settings_font_s,
    M: t.settings_font_m,
    L: t.settings_font_l,
    XL: t.settings_font_xl,
  };
  const currencyDef = CURRENCIES.find((c) => c.code === settings.currency);

  const handleImport = async () => {
    const result = await pickImportFile();
    if (result === null) return;
    if (result === 'invalid') {
      haptics.error();
      showToast(t.settings_import_bad, 'error');
      return;
    }
    setImportPreview(result);
  };

  return (
    <Screen bottomInset={40}>
      <AppText size={24} weight="800" style={{ paddingTop: 4 }}>{t.settings_title}</AppText>

      {/* Profile card */}
      <Card padding={16} radius={20} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 }}>
        <LinearGradient
          colors={['#3B82F6', '#8B5CF6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}
        >
          <AppText size={18} weight="700" color="#FFFFFF">₽</AppText>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <AppText size={16} weight="700">{t.onb_title1}</AppText>
          <AppText size={13} color={colors.textMuted} style={{ marginTop: 2 }}>{t.settings_profile}</AppText>
        </View>
      </Card>

      <SectionLabel>{t.settings_appearance}</SectionLabel>
      <SettingsGroup>
        <SettingsRow icon="Moon" iconColor={colors.purple} label={t.settings_theme} value={themeLabel} onPress={() => setSheet('theme')} />
        <SettingsRow icon="Globe" iconColor={colors.blue} label={t.settings_language} value={lang === 'ru' ? 'Русский' : 'English'} onPress={() => setSheet('language')} />
        <SettingsRow icon="Coins" iconColor={colors.green} label={t.settings_currency} value={`${currencyDef?.nameRu ?? settings.currency} ${currencyDef?.symbol ?? ''}`} onPress={() => setSheet('currency')} />
        <SettingsRow icon="Type" iconColor={colors.orange} label={t.settings_font_size} value={fontLabels[settings.fontSize]} onPress={() => setSheet('font')} last />
      </SettingsGroup>

      <SectionLabel>{t.settings_notifications}</SectionLabel>
      <SettingsGroup>
        <SettingsRow
          icon="Bell"
          iconColor={colors.orange}
          label={t.settings_notif_payments}
          switchValue={settings.notifyPayments}
          onSwitch={(v) => {
            settings.set({ notifyPayments: v });
            rescheduleNotifications().catch(() => undefined);
          }}
        />
        <SettingsRow
          icon="Target"
          iconColor={colors.green}
          label={t.settings_notif_goals}
          switchValue={settings.notifyGoals}
          onSwitch={(v) => {
            settings.set({ notifyGoals: v });
            rescheduleNotifications().catch(() => undefined);
          }}
        />
        <SettingsRow
          icon="TriangleAlert"
          iconColor={colors.red}
          label={t.settings_notif_budget}
          switchValue={settings.notifyBudget}
          onSwitch={(v) => settings.set({ notifyBudget: v })}
          last
        />
      </SettingsGroup>

      <SectionLabel>{t.settings_data}</SectionLabel>
      <SettingsGroup>
        <SettingsRow icon="CreditCard" iconColor={colors.blue} label={t.settings_my_accounts} onPress={() => router.push('/account' as never)} />
        <SettingsRow icon="Layers" iconColor={colors.purple} label={t.settings_categories} onPress={() => router.push('/category' as never)} />
        <SettingsRow
          icon="Download"
          iconColor={colors.green}
          label={t.settings_export_csv}
          onPress={() => {
            exportCSV()
              .then(() => showToast(t.settings_export_done))
              .catch(() => showToast(t.error, 'error'));
          }}
        />
        <SettingsRow
          icon="DatabaseBackup"
          iconColor={colors.teal}
          label={t.settings_export_json}
          onPress={() => {
            exportJSON()
              .then(() => showToast(t.settings_export_done))
              .catch(() => showToast(t.error, 'error'));
          }}
        />
        <SettingsRow
          icon="Upload"
          iconColor={colors.indigo}
          label={t.settings_import}
          onPress={() => {
            handleImport().catch(() => showToast(t.settings_import_bad, 'error'));
          }}
          last
        />
      </SettingsGroup>

      <View style={{ marginTop: 16 }}>
        <SettingsGroup>
          <SettingsRow icon="Trash2" iconColor={colors.red} label={t.settings_clear} danger onPress={() => setClearStep(1)} last />
        </SettingsGroup>
      </View>

      <AppText size={12} color={colors.textFaint} style={{ textAlign: 'center', marginTop: 20 }}>
        {t.settings_version(Constants.expoConfig?.version ?? '1.0.0')}
      </AppText>

      {/* Pickers */}
      <PickerSheet
        visible={sheet === 'theme'}
        onClose={() => setSheet(null)}
        title={t.settings_theme}
        options={[
          { id: 'dark', label: t.settings_theme_dark, icon: 'Moon', color: colors.purple },
          { id: 'light', label: t.settings_theme_light, icon: 'SunMedium', color: colors.orange },
          { id: 'system', label: t.settings_theme_system, icon: 'MonitorSmartphone', color: colors.blue },
        ]}
        selectedId={settings.themeMode}
        onSelect={(id) => settings.set({ themeMode: id as ThemeMode })}
      />
      <PickerSheet
        visible={sheet === 'language'}
        onClose={() => setSheet(null)}
        title={t.settings_language}
        options={[
          { id: 'ru', label: 'Русский', icon: 'Languages', color: colors.blue },
          { id: 'en', label: 'English', icon: 'Languages', color: colors.purple },
        ]}
        selectedId={lang}
        onSelect={(id) => settings.set({ language: id as Lang })}
      />
      <PickerSheet
        visible={sheet === 'currency'}
        onClose={() => setSheet(null)}
        title={t.settings_currency}
        options={CURRENCIES.map((c) => ({
          id: c.code,
          label: `${lang === 'ru' ? c.nameRu : c.nameEn} · ${c.symbol}`,
          icon: 'Coins',
          color: colors.green,
        }))}
        selectedId={settings.currency}
        onSelect={(id) => settings.set({ currency: id })}
      />
      <PickerSheet
        visible={sheet === 'font'}
        onClose={() => setSheet(null)}
        title={t.settings_font_size}
        options={(['S', 'M', 'L', 'XL'] as FontSizeSetting[]).map((size) => ({
          id: size,
          label: fontLabels[size],
          icon: 'ALargeSmall',
          color: colors.orange,
        }))}
        selectedId={settings.fontSize}
        onSelect={(id) => settings.set({ fontSize: id as FontSizeSetting })}
      />

      {/* Double-confirm clear (spec 6.12) */}
      <ConfirmModal
        visible={clearStep === 1}
        title={t.settings_clear_q}
        message={t.settings_clear_text}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onCancel={() => setClearStep(0)}
        onConfirm={() => setClearStep(2)}
      />
      <ConfirmModal
        visible={clearStep === 2}
        title={t.settings_clear_q2}
        message={t.settings_clear_text2}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        icon="TriangleAlert"
        onCancel={() => setClearStep(0)}
        onConfirm={() => {
          setClearStep(0);
          maintenanceRepo.clearAll().then(() => {
            haptics.success();
            showToast(t.deleted);
          });
        }}
      />

      {/* Import preview confirm */}
      <ConfirmModal
        visible={importPreview !== null}
        title={t.settings_import}
        message={
          importPreview
            ? t.settings_import_preview(importPreview.transactions, importPreview.accounts, importPreview.categories)
            : ''
        }
        confirmLabel={t.confirm}
        cancelLabel={t.cancel}
        icon="Upload"
        onCancel={() => setImportPreview(null)}
        onConfirm={() => {
          const preview = importPreview;
          setImportPreview(null);
          if (preview) {
            applyImport(preview)
              .then(() => {
                haptics.success();
                showToast(t.settings_import_done);
              })
              .catch(() => showToast(t.settings_import_bad, 'error'));
          }
        }}
      />
    </Screen>
  );
}
