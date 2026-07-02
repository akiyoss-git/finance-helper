import type { SQLiteDatabase } from 'expo-sqlite';
import { uid } from '@/utils/uid';

/** Adds the default "Моб. телефон" expense category to existing installs. */
export async function up(db: SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM categories WHERE name = 'Моб. телефон' AND type = 'expense'`,
  );
  if ((existing?.n ?? 0) > 0) return;
  const orderRow = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort_order) AS m FROM categories');
  await db.runAsync(
    `INSERT INTO categories (id, name, type, icon, color, budget_limit, is_custom, is_archived, sort_order)
     VALUES (?, 'Моб. телефон', 'expense', 'Phone', '#0EA5E9', NULL, 0, 0, ?)`,
    [uid(), (orderRow?.m ?? 0) + 1],
  );
}
