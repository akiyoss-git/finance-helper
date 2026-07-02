import type { SQLiteDatabase } from 'expo-sqlite';

/** Adds optional day-of-week selection for weekly recurring templates. */
export async function up(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('ALTER TABLE recurring_transactions ADD COLUMN weekdays TEXT');
}
