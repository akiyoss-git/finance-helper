import { addDaysISO, daysBetween, todayISO } from '@/utils/dates';
import type { Goal, GoalContribution } from '@/types';

/**
 * Forecasts the achievement date from the average contribution speed
 * (total saved / days since the first contribution). Returns null when
 * there is no history or the goal is already reached.
 */
export function forecastGoalDate(goal: Goal, contributions: GoalContribution[]): string | null {
  const remaining = goal.targetAmount - goal.savedAmount;
  if (remaining <= 0) return todayISO();
  if (goal.targetDate) return goal.targetDate;
  if (contributions.length === 0 || goal.savedAmount <= 0) return null;
  const dates = contributions.map((c) => c.date).sort();
  const first = dates[0];
  if (!first) return null;
  const elapsed = Math.max(1, daysBetween(first, todayISO()));
  const perDay = goal.savedAmount / elapsed;
  if (perDay <= 0) return null;
  const daysLeft = Math.ceil(remaining / perDay);
  if (daysLeft > 365 * 20) return null;
  return addDaysISO(todayISO(), daysLeft);
}
