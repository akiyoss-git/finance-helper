import type { SQLiteDatabase } from 'expo-sqlite';

/** Renames the default "Накопления" category to "Накопления на цели". */
export async function up(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(
    `UPDATE categories SET name = 'Накопления на цели' WHERE name = 'Накопления' AND is_custom = 0 AND type = 'expense'`,
  );
}
