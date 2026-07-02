import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import type { BigPurchase, Priority, PurchaseStatus } from '@/types';

interface PurchaseRow {
  id: string;
  title: string;
  cost: number;
  saved_amount: number;
  purchase_date: string | null;
  priority: Priority;
  status: PurchaseStatus;
  comment: string | null;
  created_at: string;
}

function mapRow(row: PurchaseRow): BigPurchase {
  return {
    id: row.id,
    title: row.title,
    cost: row.cost,
    savedAmount: row.saved_amount,
    purchaseDate: row.purchase_date,
    priority: row.priority,
    status: row.status,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export interface PurchaseInput {
  title: string;
  cost: number;
  purchaseDate: string | null;
  priority: Priority;
  comment: string | null;
}

export const purchasesRepo = {
  list(): Promise<BigPurchase[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<PurchaseRow>(
        `SELECT * FROM big_purchases ORDER BY
           CASE status WHEN 'in_progress' THEN 0 WHEN 'planned' THEN 1 WHEN 'completed' THEN 2 ELSE 3 END,
           CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
           COALESCE(purchase_date, '9999-12-31') ASC`,
      );
      return rows.map(mapRow);
    });
  },

  listActive(): Promise<BigPurchase[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<PurchaseRow>(
        `SELECT * FROM big_purchases WHERE status IN ('planned', 'in_progress')
         ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
                  COALESCE(purchase_date, '9999-12-31') ASC`,
      );
      return rows.map(mapRow);
    });
  },

  getById(id: string): Promise<BigPurchase | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<PurchaseRow>('SELECT * FROM big_purchases WHERE id = ?', [id]);
      return row ? mapRow(row) : null;
    });
  },

  async create(input: PurchaseInput, initialSaved: number): Promise<string> {
    const id = uid();
    await withDb((db) =>
      db.runAsync(
        `INSERT INTO big_purchases (id, title, cost, saved_amount, purchase_date, priority, status, comment, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, input.title, input.cost, initialSaved, input.purchaseDate, input.priority,
          initialSaved > 0 ? 'in_progress' : 'planned', input.comment, new Date().toISOString()],
      ),
    );
    invalidateDb();
    return id;
  },

  async update(id: string, input: PurchaseInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        'UPDATE big_purchases SET title = ?, cost = ?, purchase_date = ?, priority = ?, comment = ? WHERE id = ?',
        [input.title, input.cost, input.purchaseDate, input.priority, input.comment, id],
      ),
    );
    invalidateDb();
  },

  async addSaved(id: string, amount: number): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        `UPDATE big_purchases SET saved_amount = saved_amount + ?,
           status = CASE WHEN status = 'planned' THEN 'in_progress' ELSE status END
         WHERE id = ?`,
        [amount, id],
      ),
    );
    invalidateDb();
  },

  async setStatus(id: string, status: PurchaseStatus): Promise<void> {
    await withDb((db) => db.runAsync('UPDATE big_purchases SET status = ? WHERE id = ?', [status, id]));
    invalidateDb();
  },

  async delete(id: string): Promise<void> {
    await withDb((db) => db.runAsync('DELETE FROM big_purchases WHERE id = ?', [id]));
    invalidateDb();
  },
};
