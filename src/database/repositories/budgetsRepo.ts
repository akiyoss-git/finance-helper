import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import { transactionsRepo } from './transactionsRepo';
import type { Budget, BudgetCategoryProgress } from '@/types';

interface BudgetRow {
  id: string;
  month: string;
  planned_income: number;
  created_at: string;
}

function mapBudget(row: BudgetRow): Budget {
  return { id: row.id, month: row.month, plannedIncome: row.planned_income, createdAt: row.created_at };
}

export interface LimitInput {
  categoryId: string;
  percent: number | null;
  limitAmount: number;
}

export const budgetsRepo = {
  get(month: string): Promise<Budget | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<BudgetRow>('SELECT * FROM budgets WHERE month = ?', [month]);
      return row ? mapBudget(row) : null;
    });
  },

  async getOrCreate(month: string): Promise<Budget> {
    const existing = await this.get(month);
    if (existing) return existing;
    const id = uid();
    const createdAt = new Date().toISOString();
    await withDb((db) =>
      db.runAsync('INSERT OR IGNORE INTO budgets (id, month, planned_income, created_at) VALUES (?, ?, 0, ?)', [
        id,
        month,
        createdAt,
      ]),
    );
    invalidateDb();
    return (await this.get(month)) ?? { id, month, plannedIncome: 0, createdAt };
  },

  async setPlannedIncome(month: string, plannedIncome: number): Promise<void> {
    const budget = await this.getOrCreate(month);
    await withDb((db) => db.runAsync('UPDATE budgets SET planned_income = ? WHERE id = ?', [plannedIncome, budget.id]));
    invalidateDb();
  },

  async setLimits(month: string, limits: LimitInput[]): Promise<void> {
    const budget = await this.getOrCreate(month);
    await withDb((db) =>
      db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM budget_categories WHERE budget_id = ?', [budget.id]);
        for (const limit of limits) {
          if (limit.limitAmount <= 0 && limit.percent === null) continue;
          await db.runAsync(
            'INSERT INTO budget_categories (id, budget_id, category_id, percent, limit_amount) VALUES (?, ?, ?, ?, ?)',
            [uid(), budget.id, limit.categoryId, limit.percent, limit.limitAmount],
          );
        }
      }),
    );
    invalidateDb();
  },

  /** Configured limits joined with categories and actual month spending. */
  async progress(month: string): Promise<BudgetCategoryProgress[]> {
    const rows = await withDb((db) =>
      db.getAllAsync<{
        category_id: string;
        name: string;
        icon: string;
        color: string;
        percent: number | null;
        limit_amount: number;
      }>(
        `SELECT bc.category_id, c.name, c.icon, c.color, bc.percent, bc.limit_amount
         FROM budget_categories bc
         JOIN budgets b ON b.id = bc.budget_id
         JOIN categories c ON c.id = bc.category_id
         WHERE b.month = ?
         ORDER BY bc.limit_amount DESC`,
        [month],
      ),
    );
    const spent = await transactionsRepo.spentByCategory(month);
    return rows.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.name,
      categoryIcon: r.icon,
      categoryColor: r.color,
      percent: r.percent,
      limitAmount: r.limit_amount,
      spent: spent.get(r.category_id) ?? 0,
    }));
  },
};
