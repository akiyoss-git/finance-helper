import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import { todayISO } from '@/utils/dates';
import { SAVINGS_CATEGORY_NAME } from '@/constants';
import { categoriesRepo } from './categoriesRepo';
import { transactionsRepo } from './transactionsRepo';
import type { Goal, GoalContribution, GoalStatus, Priority } from '@/types';

interface GoalRow {
  id: string;
  title: string;
  target_amount: number;
  saved_amount: number;
  target_date: string | null;
  priority: Priority;
  status: GoalStatus;
  comment: string | null;
  photo_uri: string | null;
  created_at: string;
}

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    targetAmount: row.target_amount,
    savedAmount: row.saved_amount,
    targetDate: row.target_date,
    priority: row.priority,
    status: row.status,
    comment: row.comment,
    photoUri: row.photo_uri,
    createdAt: row.created_at,
  };
}

export interface GoalInput {
  title: string;
  targetAmount: number;
  targetDate: string | null;
  priority: Priority;
  comment: string | null;
  photoUri: string | null;
}

export const goalsRepo = {
  list(): Promise<Goal[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<GoalRow>(
        `SELECT * FROM goals ORDER BY
           CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END,
           CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
           COALESCE(target_date, '9999-12-31') ASC`,
      );
      return rows.map(mapGoal);
    });
  },

  getById(id: string): Promise<Goal | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<GoalRow>('SELECT * FROM goals WHERE id = ?', [id]);
      return row ? mapGoal(row) : null;
    });
  },

  async create(input: GoalInput, initialSaved: number): Promise<string> {
    const id = uid();
    await withDb(async (db) => {
      await db.runAsync(
        `INSERT INTO goals (id, title, target_amount, saved_amount, target_date, priority, status, comment, photo_uri, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
        [id, input.title, input.targetAmount, initialSaved, input.targetDate, input.priority,
          input.comment, input.photoUri, new Date().toISOString()],
      );
      if (initialSaved > 0) {
        await db.runAsync(
          'INSERT INTO goal_contributions (id, goal_id, amount, date, transaction_id) VALUES (?, ?, ?, ?, NULL)',
          [uid(), id, initialSaved, todayISO()],
        );
      }
    });
    invalidateDb();
    return id;
  },

  async update(id: string, input: GoalInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        'UPDATE goals SET title = ?, target_amount = ?, target_date = ?, priority = ?, comment = ?, photo_uri = ? WHERE id = ?',
        [input.title, input.targetAmount, input.targetDate, input.priority, input.comment, input.photoUri, id],
      ),
    );
    await this.syncStatus(id);
    invalidateDb();
  },

  async setStatus(id: string, status: GoalStatus): Promise<void> {
    await withDb((db) => db.runAsync('UPDATE goals SET status = ? WHERE id = ?', [status, id]));
    invalidateDb();
  },

  /** Marks the goal completed when saved >= target (and back to active when not). */
  async syncStatus(id: string): Promise<boolean> {
    const goal = await this.getById(id);
    if (!goal || goal.status === 'paused') return false;
    const shouldComplete = goal.savedAmount >= goal.targetAmount;
    const next: GoalStatus = shouldComplete ? 'completed' : 'active';
    if (next !== goal.status) {
      await withDb((db) => db.runAsync('UPDATE goals SET status = ? WHERE id = ?', [next, id]));
      return shouldComplete;
    }
    return false;
  },

  /**
   * Adds a contribution. When accountId is set, also creates an expense
   * transaction in the "Накопления" category so the money leaves the account.
   * Returns true when the goal just became completed.
   */
  async contribute(goalId: string, amount: number, date: string, accountId: string | null): Promise<boolean> {
    let transactionId: string | null = null;
    if (accountId) {
      const savings = await categoriesRepo.findByName(SAVINGS_CATEGORY_NAME, 'expense');
      const goal = await this.getById(goalId);
      transactionId = await transactionsRepo.create({
        type: 'expense',
        amount,
        accountId,
        categoryId: savings?.id ?? null,
        date,
        comment: goal ? `→ ${goal.title}` : null,
      });
    }
    await withDb(async (db) => {
      await db.runAsync(
        'INSERT INTO goal_contributions (id, goal_id, amount, date, transaction_id) VALUES (?, ?, ?, ?, ?)',
        [uid(), goalId, amount, date, transactionId],
      );
      await db.runAsync('UPDATE goals SET saved_amount = saved_amount + ? WHERE id = ?', [amount, goalId]);
    });
    const completed = await this.syncStatus(goalId);
    invalidateDb();
    return completed;
  },

  contributions(goalId: string): Promise<GoalContribution[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{
        id: string;
        goal_id: string;
        amount: number;
        date: string;
        transaction_id: string | null;
      }>('SELECT * FROM goal_contributions WHERE goal_id = ? ORDER BY date DESC', [goalId]);
      return rows.map((r) => ({ id: r.id, goalId: r.goal_id, amount: r.amount, date: r.date, transactionId: r.transaction_id }));
    });
  },

  /** Deletes the goal; linked transactions stay in history. */
  async delete(id: string): Promise<void> {
    await withDb((db) => db.runAsync('DELETE FROM goals WHERE id = ?', [id]));
    invalidateDb();
  },

  /** Nearest active goal for the dashboard widget. */
  nearest(): Promise<Goal | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<GoalRow>(
        `SELECT * FROM goals WHERE status = 'active'
         ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
                  COALESCE(target_date, '9999-12-31') ASC
         LIMIT 1`,
      );
      return row ? mapGoal(row) : null;
    });
  },
};
