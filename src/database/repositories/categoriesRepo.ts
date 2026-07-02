import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import type { Category, CategoryType } from '@/types';

interface CategoryRow {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  budget_limit: number | null;
  is_custom: number;
  is_archived: number;
  sort_order: number;
}

function mapRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    budgetLimit: row.budget_limit,
    isCustom: row.is_custom === 1,
    isArchived: row.is_archived === 1,
    sortOrder: row.sort_order,
  };
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  budgetLimit: number | null;
}

export const categoriesRepo = {
  list(type?: CategoryType, includeArchived = false): Promise<Category[]> {
    return withDb(async (db) => {
      const where: string[] = [];
      const params: string[] = [];
      if (type) {
        where.push('type = ?');
        params.push(type);
      }
      if (!includeArchived) where.push('is_archived = 0');
      const rows = await db.getAllAsync<CategoryRow>(
        `SELECT * FROM categories ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY sort_order ASC, name ASC`,
        params,
      );
      return rows.map(mapRow);
    });
  },

  getById(id: string): Promise<Category | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]);
      return row ? mapRow(row) : null;
    });
  },

  findByName(name: string, type: CategoryType): Promise<Category | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<CategoryRow>(
        'SELECT * FROM categories WHERE name = ? AND type = ? LIMIT 1',
        [name, type],
      );
      return row ? mapRow(row) : null;
    });
  },

  async create(input: CategoryInput): Promise<string> {
    const id = uid();
    await withDb(async (db) => {
      const orderRow = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort_order) AS m FROM categories');
      await db.runAsync(
        `INSERT INTO categories (id, name, type, icon, color, budget_limit, is_custom, is_archived, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)`,
        [id, input.name, input.type, input.icon, input.color, input.budgetLimit, (orderRow?.m ?? 0) + 1],
      );
    });
    invalidateDb();
    return id;
  },

  async update(id: string, input: CategoryInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        'UPDATE categories SET name = ?, type = ?, icon = ?, color = ?, budget_limit = ? WHERE id = ?',
        [input.name, input.type, input.icon, input.color, input.budgetLimit, id],
      ),
    );
    invalidateDb();
  },

  async setArchived(id: string, archived: boolean): Promise<void> {
    await withDb((db) => db.runAsync('UPDATE categories SET is_archived = ? WHERE id = ?', [archived ? 1 : 0, id]));
    invalidateDb();
  },

  usageCount(id: string): Promise<number> {
    return withDb(async (db) => {
      const tx = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM transactions WHERE category_id = ?',
        [id],
      );
      const rec = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM recurring_transactions WHERE category_id = ?',
        [id],
      );
      return (tx?.n ?? 0) + (rec?.n ?? 0);
    });
  },

  /** Deletes a custom, unused category. Returns false when it is in use or not custom. */
  async deleteIfUnused(id: string): Promise<boolean> {
    const cat = await this.getById(id);
    if (!cat || !cat.isCustom) return false;
    if ((await this.usageCount(id)) > 0) return false;
    await withDb(async (db) => {
      await db.runAsync('DELETE FROM budget_categories WHERE category_id = ?', [id]);
      await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
    });
    invalidateDb();
    return true;
  },
};
