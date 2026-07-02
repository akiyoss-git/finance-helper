import type { SQLiteDatabase } from 'expo-sqlite';

/** Loan tracking on recurring templates: total debt amount and last payment date. */
export async function up(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('ALTER TABLE recurring_transactions ADD COLUMN total_debt INTEGER');
  await db.execAsync('ALTER TABLE recurring_transactions ADD COLUMN end_date TEXT');
}
