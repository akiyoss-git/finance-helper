import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import type { Debt, DebtDirection, DebtPayment, DebtStatus } from '@/types';

interface DebtRow {
  id: string;
  direction: DebtDirection;
  counterparty: string;
  amount: number;
  remaining_amount: number;
  date: string;
  due_date: string | null;
  status: DebtStatus;
  comment: string | null;
}

function mapRow(row: DebtRow): Debt {
  return {
    id: row.id,
    direction: row.direction,
    counterparty: row.counterparty,
    amount: row.amount,
    remainingAmount: row.remaining_amount,
    date: row.date,
    dueDate: row.due_date,
    status: row.status,
    comment: row.comment,
  };
}

export interface DebtInput {
  direction: DebtDirection;
  counterparty: string;
  amount: number;
  date: string;
  dueDate: string | null;
  comment: string | null;
}

export const debtsRepo = {
  list(direction?: DebtDirection): Promise<Debt[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<DebtRow>(
        `SELECT * FROM debts ${direction ? 'WHERE direction = ?' : ''}
         ORDER BY CASE status WHEN 'closed' THEN 1 ELSE 0 END, COALESCE(due_date, '9999-12-31') ASC, date DESC`,
        direction ? [direction] : [],
      );
      return rows.map(mapRow);
    });
  },

  getById(id: string): Promise<Debt | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<DebtRow>('SELECT * FROM debts WHERE id = ?', [id]);
      return row ? mapRow(row) : null;
    });
  },

  async create(input: DebtInput): Promise<string> {
    const id = uid();
    await withDb((db) =>
      db.runAsync(
        `INSERT INTO debts (id, direction, counterparty, amount, remaining_amount, date, due_date, status, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [id, input.direction, input.counterparty, input.amount, input.amount, input.date, input.dueDate, input.comment],
      ),
    );
    invalidateDb();
    return id;
  },

  /** Updates fields; remaining is adjusted by the amount delta (never below 0). */
  async update(id: string, input: DebtInput): Promise<void> {
    const debt = await this.getById(id);
    if (!debt) return;
    const paid = debt.amount - debt.remainingAmount;
    const remaining = Math.max(0, input.amount - paid);
    const status: DebtStatus = remaining === 0 ? 'closed' : paid > 0 ? 'partial' : 'active';
    await withDb((db) =>
      db.runAsync(
        `UPDATE debts SET direction = ?, counterparty = ?, amount = ?, remaining_amount = ?, date = ?, due_date = ?, status = ?, comment = ?
         WHERE id = ?`,
        [input.direction, input.counterparty, input.amount, remaining, input.date, input.dueDate, status, input.comment, id],
      ),
    );
    invalidateDb();
  },

  /** Registers a payment; closes the debt at zero remaining. Returns true when closed. */
  async pay(id: string, amount: number, date: string): Promise<boolean> {
    const debt = await this.getById(id);
    if (!debt) return false;
    const capped = Math.min(amount, debt.remainingAmount);
    const remaining = debt.remainingAmount - capped;
    const status: DebtStatus = remaining === 0 ? 'closed' : 'partial';
    await withDb(async (db) => {
      await db.runAsync('INSERT INTO debt_payments (id, debt_id, amount, date) VALUES (?, ?, ?, ?)', [uid(), id, capped, date]);
      await db.runAsync('UPDATE debts SET remaining_amount = ?, status = ? WHERE id = ?', [remaining, status, id]);
    });
    invalidateDb();
    return remaining === 0;
  },

  payments(id: string): Promise<DebtPayment[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<{ id: string; debt_id: string; amount: number; date: string }>(
        'SELECT * FROM debt_payments WHERE debt_id = ? ORDER BY date DESC',
        [id],
      );
      return rows.map((r) => ({ id: r.id, debtId: r.debt_id, amount: r.amount, date: r.date }));
    });
  },

  paymentCount(id: string): Promise<number> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM debt_payments WHERE debt_id = ?', [id]);
      return row?.n ?? 0;
    });
  },

  async delete(id: string): Promise<void> {
    await withDb((db) => db.runAsync('DELETE FROM debts WHERE id = ?', [id]));
    invalidateDb();
  },

  /** Nearest active debt with a due date (dashboard/notifications). */
  nearestDue(): Promise<Debt | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<DebtRow>(
        `SELECT * FROM debts WHERE status != 'closed' AND due_date IS NOT NULL ORDER BY due_date ASC LIMIT 1`,
      );
      return row ? mapRow(row) : null;
    });
  },
};
