import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import { monthRange } from '@/utils/dates';
import type { Transaction, TransactionListItem, TransactionType } from '@/types';

interface TxRow {
  id: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  date: string;
  comment: string | null;
  recurring_id: string | null;
  created_at: string;
  updated_at: string;
  category_name?: string | null;
  category_icon?: string | null;
  category_color?: string | null;
  account_name?: string;
  to_account_name?: string | null;
}

function mapTx(row: TxRow): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    accountId: row.account_id,
    toAccountId: row.to_account_id,
    categoryId: row.category_id,
    date: row.date,
    comment: row.comment,
    recurringId: row.recurring_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapListItem(row: TxRow): TransactionListItem {
  return {
    ...mapTx(row),
    categoryName: row.category_name ?? null,
    categoryIcon: row.category_icon ?? null,
    categoryColor: row.category_color ?? null,
    accountName: row.account_name ?? '',
    toAccountName: row.to_account_name ?? null,
  };
}

const JOINED_SELECT = `
  SELECT t.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color,
         a.name AS account_name, b.name AS to_account_name
  FROM transactions t
  LEFT JOIN categories c ON c.id = t.category_id
  JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts b ON b.id = t.to_account_id
`;

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  date: string;
  comment?: string | null;
  recurringId?: string | null;
}

export interface HistoryFilter {
  search?: string;
  type?: TransactionType | null;
  categoryId?: string | null;
  accountId?: string | null;
  from?: string | null;
  to?: string | null;
  sort?: 'date' | 'amount';
  limit?: number;
  offset?: number;
}

export interface CategorySpending {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  total: number;
}

export const transactionsRepo = {
  async create(input: TransactionInput): Promise<string> {
    const id = uid();
    const now = new Date().toISOString();
    await withDb((db) =>
      db.runAsync(
        `INSERT INTO transactions (id, type, amount, account_id, to_account_id, category_id, date, comment, recurring_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, input.type, input.amount, input.accountId, input.toAccountId ?? null,
          input.categoryId ?? null, input.date, input.comment ?? null, input.recurringId ?? null, now, now],
      ),
    );
    invalidateDb();
    return id;
  },

  async update(id: string, input: TransactionInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        `UPDATE transactions SET type = ?, amount = ?, account_id = ?, to_account_id = ?, category_id = ?, date = ?, comment = ?, updated_at = ?
         WHERE id = ?`,
        [input.type, input.amount, input.accountId, input.toAccountId ?? null,
          input.categoryId ?? null, input.date, input.comment ?? null, new Date().toISOString(), id],
      ),
    );
    invalidateDb();
  },

  async delete(id: string): Promise<void> {
    await withDb(async (db) => {
      await db.runAsync('UPDATE goal_contributions SET transaction_id = NULL WHERE transaction_id = ?', [id]);
      await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    });
    invalidateDb();
  },

  getById(id: string): Promise<TransactionListItem | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<TxRow>(`${JOINED_SELECT} WHERE t.id = ?`, [id]);
      return row ? mapListItem(row) : null;
    });
  },

  recent(limit: number): Promise<TransactionListItem[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<TxRow>(
        `${JOINED_SELECT} ORDER BY t.date DESC, t.created_at DESC LIMIT ?`,
        [limit],
      );
      return rows.map(mapListItem);
    });
  },

  list(filter: HistoryFilter): Promise<TransactionListItem[]> {
    return withDb(async (db) => {
      const where: string[] = [];
      const params: (string | number)[] = [];
      if (filter.search) {
        where.push(`(t.comment LIKE ? OR c.name LIKE ? OR CAST(t.amount / 100 AS TEXT) LIKE ?)`);
        const q = `%${filter.search}%`;
        params.push(q, q, `%${filter.search.replace(',', '.')}%`);
      }
      if (filter.type) {
        where.push('t.type = ?');
        params.push(filter.type);
      }
      if (filter.categoryId) {
        where.push('t.category_id = ?');
        params.push(filter.categoryId);
      }
      if (filter.accountId) {
        where.push('(t.account_id = ? OR t.to_account_id = ?)');
        params.push(filter.accountId, filter.accountId);
      }
      if (filter.from) {
        where.push('t.date >= ?');
        params.push(filter.from);
      }
      if (filter.to) {
        where.push('t.date <= ?');
        params.push(filter.to);
      }
      const order = filter.sort === 'amount' ? 't.amount DESC' : 't.date DESC, t.created_at DESC';
      params.push(filter.limit ?? 100, filter.offset ?? 0);
      const rows = await db.getAllAsync<TxRow>(
        `${JOINED_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${order} LIMIT ? OFFSET ?`,
        params,
      );
      return rows.map(mapListItem);
    });
  },

  /** Income / expense totals for a date range (transfers excluded). */
  totals(from: string, to: string): Promise<{ income: number; expense: number }> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<{ income: number | null; expense: number | null }>(
        `SELECT
           SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
           SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
         FROM transactions WHERE date >= ? AND date <= ?`,
        [from, to],
      );
      return { income: row?.income ?? 0, expense: row?.expense ?? 0 };
    });
  },

  monthTotals(monthKey: string): Promise<{ income: number; expense: number }> {
    const { from, to } = monthRange(monthKey);
    return this.totals(from, to);
  },

  categoryBreakdown(from: string, to: string, type: 'expense' | 'income' = 'expense'): Promise<CategorySpending[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ category_id: string; name: string; icon: string; color: string; total: number }>(
        `SELECT c.id AS category_id, c.name, c.icon, c.color, SUM(t.amount) AS total
         FROM transactions t JOIN categories c ON c.id = t.category_id
         WHERE t.type = ? AND t.date >= ? AND t.date <= ?
         GROUP BY c.id ORDER BY total DESC`,
        [type, from, to],
      );
      return rows.map((r) => ({ categoryId: r.category_id, name: r.name, icon: r.icon, color: r.color, total: r.total }));
    });
  },

  /** Total amount already created per recurring template (loan repayment progress). */
  sumByRecurringIds(ids: string[]): Promise<Map<string, number>> {
    if (ids.length === 0) return Promise.resolve(new Map());
    return withDb(async (db) => {
      const placeholders = ids.map(() => '?').join(', ');
      const rows = await db.getAllAsync<{ recurring_id: string; total: number }>(
        `SELECT recurring_id, SUM(amount) AS total FROM transactions
         WHERE recurring_id IN (${placeholders}) GROUP BY recurring_id`,
        ids,
      );
      return new Map(rows.map((r) => [r.recurring_id, r.total]));
    });
  },

  /** Spending per expense category within a month, keyed by category id. */
  spentByCategory(monthKey: string): Promise<Map<string, number>> {
    const { from, to } = monthRange(monthKey);
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ category_id: string; total: number }>(
        `SELECT category_id, SUM(amount) AS total FROM transactions
         WHERE type = 'expense' AND category_id IS NOT NULL AND date >= ? AND date <= ?
         GROUP BY category_id`,
        [from, to],
      );
      return new Map(rows.map((r) => [r.category_id, r.total]));
    });
  },

  /** Income/expense pairs per week bucket (0..4) of a month. */
  weeklyDynamics(monthKey: string): Promise<{ week: number; income: number; expense: number }[]> {
    const { from, to } = monthRange(monthKey);
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ week: number; income: number | null; expense: number | null }>(
        `SELECT MIN(4, (CAST(strftime('%d', date) AS INTEGER) - 1) / 7) AS week,
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
         FROM transactions WHERE date >= ? AND date <= ? AND type != 'transfer'
         GROUP BY week ORDER BY week`,
        [from, to],
      );
      return rows.map((r) => ({ week: r.week, income: r.income ?? 0, expense: r.expense ?? 0 }));
    });
  },

  /** Daily expense series for a range: [{date, total}]. */
  dailyExpenses(from: string, to: string): Promise<{ date: string; total: number }[]> {
    return withDb((db) =>
      db.getAllAsync<{ date: string; total: number }>(
        `SELECT date, SUM(amount) AS total FROM transactions
         WHERE type = 'expense' AND date >= ? AND date <= ?
         GROUP BY date ORDER BY date`,
        [from, to],
      ),
    );
  },

  /** Monthly expense/income series for a year. */
  monthlyDynamics(year: number): Promise<{ month: string; income: number; expense: number }[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ month: string; income: number | null; expense: number | null }>(
        `SELECT substr(date, 1, 7) AS month,
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
         FROM transactions WHERE date >= ? AND date <= ? AND type != 'transfer'
         GROUP BY month ORDER BY month`,
        [`${year}-01-01`, `${year}-12-31`],
      );
      return rows.map((r) => ({ month: r.month, income: r.income ?? 0, expense: r.expense ?? 0 }));
    });
  },

  topExpenses(from: string, to: string, limit: number): Promise<TransactionListItem[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<TxRow>(
        `${JOINED_SELECT} WHERE t.type = 'expense' AND t.date >= ? AND t.date <= ?
         ORDER BY t.amount DESC LIMIT ?`,
        [from, to, limit],
      );
      return rows.map(mapListItem);
    });
  },

  /** Average expense per transaction per category ("средний чек"). */
  averageCheck(from: string, to: string): Promise<{ name: string; color: string; avg: number }[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ name: string; color: string; avg: number }>(
        `SELECT c.name, c.color, AVG(t.amount) AS avg
         FROM transactions t JOIN categories c ON c.id = t.category_id
         WHERE t.type = 'expense' AND t.date >= ? AND t.date <= ?
         GROUP BY c.id ORDER BY avg DESC LIMIT 6`,
        [from, to],
      );
      return rows.map((r) => ({ ...r, avg: Math.round(r.avg) }));
    });
  },

  count(): Promise<number> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM transactions');
      return row?.n ?? 0;
    });
  },
};
