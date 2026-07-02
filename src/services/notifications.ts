import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getDict } from '@/i18n';
import { useSettings } from '@/store/settings';
import { recurringRepo } from '@/database/repositories/recurringRepo';
import { debtsRepo } from '@/database/repositories/debtsRepo';
import { goalsRepo } from '@/database/repositories/goalsRepo';
import { formatMoney } from '@/utils/money';
import { currencySymbol } from '@/constants';
import { addDaysISO, parseISODate, todayISO } from '@/utils/dates';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let permissionGranted: boolean | null = null;

async function ensurePermission(): Promise<boolean> {
  if (permissionGranted !== null) return permissionGranted;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Напоминания',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    permissionGranted = true;
    return true;
  }
  const req = await Notifications.requestPermissionsAsync();
  permissionGranted = req.granted;
  return req.granted;
}

function atNine(iso: string): Date {
  const d = parseISODate(iso);
  d.setHours(9, 0, 0, 0);
  return d;
}

/**
 * Reschedules all local reminders from current DB state. Fully offline:
 * only local schedulable triggers are used.
 */
export async function rescheduleNotifications(): Promise<void> {
  try {
    const settings = useSettings.getState();
    if (!settings.notifyPayments && !settings.notifyGoals) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }
    if (!(await ensurePermission())) return;
    const t = getDict(settings.language);
    const symbol = currencySymbol(settings.currency);
    const today = todayISO();

    await Notifications.cancelAllScheduledNotificationsAsync();
    const schedule = async (date: Date, title: string, body: string) => {
      if (date.getTime() <= Date.now()) return;
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
      });
    };

    if (settings.notifyPayments) {
      // Recurring payments: remind one day before the next run.
      const recurring = await recurringRepo.list();
      for (const item of recurring.filter((r) => r.isActive).slice(0, 20)) {
        const remindDate = addDaysISO(item.nextRunDate, -1);
        await schedule(
          atNine(remindDate >= today ? remindDate : item.nextRunDate),
          t.recurring_title,
          `${item.categoryName} · ${formatMoney(item.amount, symbol)}`,
        );
      }
      // Debts: remind on the due date.
      const debts = await debtsRepo.list();
      for (const debt of debts.filter((d) => d.status !== 'closed' && d.dueDate).slice(0, 20)) {
        await schedule(
          atNine(debt.dueDate as string),
          t.debts_title,
          `${debt.counterparty} · ${formatMoney(debt.remainingAmount, symbol)}`,
        );
      }
    }

    if (settings.notifyGoals) {
      // Weekly nudge for the nearest active goal.
      const goal = await goalsRepo.nearest();
      if (goal) {
        await schedule(
          atNine(addDaysISO(today, 7)),
          t.goals_title,
          `${goal.title}: ${formatMoney(goal.targetAmount - goal.savedAmount, symbol)}`,
        );
      }
    }
  } catch (err) {
    console.warn('[notifications]', err);
  }
}

/** Immediate local notification for budget overruns. */
export async function notifyBudgetExceeded(categoryName: string): Promise<void> {
  try {
    const settings = useSettings.getState();
    if (!settings.notifyBudget) return;
    if (!(await ensurePermission())) return;
    const t = getDict(settings.language);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t.planning_title,
        body: `${t.settings_notif_budget}: ${categoryName}`,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('[notifications]', err);
  }
}
