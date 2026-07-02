import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import { nextRunAfter, todayISO } from '@/utils/dates';
import { transactionsRepo } from './transactionsRepo';
import type { Frequency, RecurringListItem, RecurringTransaction } from '@/types';

interface RecurringRow {
  id: string;
  template_type: 'income' | 'expense';
  amount: number;
  category_id: string;
  account_id: string;
  frequency: Frequency;
  next_run_date: string;
  weekdays: string | null;
  total_debt: number | null;
  end_date: string | null;
  comment: string | null;
  is_active: number;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  account_name?: string;
}

function parseWeekdays(raw: string | null): number[] | null {
  if (!raw) return null;
  const days = raw
    .split(',')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  return days.length > 0 ? days : null;
}

function serializeWeekdays(weekdays: number[] | null | undefined): string | null {
  if (!weekdays || weekdays.length === 0) return null;
  return [...new Set(weekdays)].sort((a, b) => a - b).join(',');
}

function mapRow(row: RecurringRow): RecurringTransaction {
  return {
    id: row.id,
    templateType: row.template_type,
    amount: row.amount,
    categoryId: row.category_id,
    accountId: row.account_id,
    frequency: row.frequency,
    nextRunDate: row.next_run_date,
    weekdays: parseWeekdays(row.weekdays),
    totalDebt: row.total_debt,
    endDate: row.end_date,
    comment: row.comment,
    isActive: row.is_active === 1,
  };
}

function mapListItem(row: RecurringRow): RecurringListItem {
  return {
    ...mapRow(row),
    categoryName: row.category_name ?? '',
    categoryIcon: row.category_icon ?? 'Repeat',
    categoryColor: row.category_color ?? '#3B82F6',
    accountName: row.account_name ?? '',
  };
}

const JOINED = `
  SELECT r.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color, a.name AS account_name
  FROM recurring_transactions r
  JOIN categories c ON c.id = r.category_id
  JOIN accounts a ON a.id = r.account_id
`;

export interface RecurringInput {
  templateType: 'income' | 'expense';
  amount: number;
  categoryId: string;
  accountId: string;
  frequency: Frequency;
  nextRunDate: string;
  weekdays?: number[] | null;
  totalDebt?: number | null;
  endDate?: string | null;
  comment: string | null;
}

export const recurringRepo = {
  list(): Promise<RecurringListItem[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<RecurringRow>(`${JOINED} ORDER BY r.is_active DESC, r.next_run_date ASC`);
      return rows.map(mapListItem);
    });
  },

  getById(id: string): Promise<RecurringListItem | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<RecurringRow>(`${JOINED} WHERE r.id = ?`, [id]);
      return row ? mapListItem(row) : null;
    });
  },

  async create(input: RecurringInput): Promise<string> {
    const id = uid();
    await withDb((db) =>
      db.runAsync(
        `INSERT INTO recurring_transactions (id, template_type, amount, category_id, account_id, frequency, next_run_date, weekdays, total_debt, end_date, comment, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [id, input.templateType, input.amount, input.categoryId, input.accountId, input.frequency,
          input.nextRunDate, serializeWeekdays(input.weekdays), input.totalDebt ?? null, input.endDate ?? null, input.comment],
      ),
    );
    invalidateDb();
    return id;
  },

  async update(id: string, input: RecurringInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        `UPDATE recurring_transactions SET template_type = ?, amount = ?, category_id = ?, account_id = ?, frequency = ?, next_run_date = ?, weekdays = ?, total_debt = ?, end_date = ?, comment = ?
         WHERE id = ?`,
        [input.templateType, input.amount, input.categoryId, input.accountId, input.frequency,
          input.nextRunDate, serializeWeekdays(input.weekdays), input.totalDebt ?? null, input.endDate ?? null, input.comment, id],
      ),
    );
    invalidateDb();
  },

  async setActive(id: string, active: boolean): Promise<void> {
    await withDb((db) => db.runAsync('UPDATE recurring_transactions SET is_active = ? WHERE id = ?', [active ? 1 : 0, id]));
    invalidateDb();
  },

  async delete(id: string): Promise<void> {
    await withDb(async (db) => {
      await db.runAsync('UPDATE transactions SET recurring_id = NULL WHERE recurring_id = ?', [id]);
      await db.runAsync('DELETE FROM recurring_transactions WHERE id = ?', [id]);
    });
    invalidateDb();
  },

  /** Next upcoming active template (dashboard widget). */
  nearest(): Promise<RecurringListItem | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<RecurringRow>(`${JOINED} WHERE r.is_active = 1 ORDER BY r.next_run_date ASC LIMIT 1`);
      return row ? mapListItem(row) : null;
    });
  },

  /**
   * Creates missed transactions for all active templates whose next run date
   * has passed, advancing each template's date. Returns created count.
   */
  async runDue(): Promise<number> {
    const today = todayISO();
    const rows = await withDb((db) =>
      db.getAllAsync<RecurringRow>('SELECT * FROM recurring_transactions WHERE is_active = 1 AND next_run_date <= ?', [
        today,
      ]),
    );
    let created = 0;
    for (const row of rows) {
      const weekdays = parseWeekdays(row.weekdays);
      let runDate = row.next_run_date;
      // Guard against pathological loops (e.g. clock jumps): cap at 400 runs.
      let guard = 0;
      while (runDate <= today && guard < 400 && (!row.end_date || runDate <= row.end_date)) {
        await transactionsRepo.create({
          type: row.template_type,
          amount: row.amount,
          accountId: row.account_id,
          categoryId: row.category_id,
          date: runDate,
          comment: row.comment,
          recurringId: row.id,
        });
        created += 1;
        runDate = nextRunAfter(runDate, row.frequency, weekdays);
        guard += 1;
      }
      // The loan is fully paid out: deactivate the template past its end date.
      const finished = row.end_date !== null && runDate > row.end_date;
      await withDb((db) =>
        db.runAsync('UPDATE recurring_transactions SET next_run_date = ?, is_active = ? WHERE id = ?', [
          runDate,
          finished ? 0 : 1,
          row.id,
        ]),
      );
    }
    if (created > 0) invalidateDb();
    return created;
  },
};
