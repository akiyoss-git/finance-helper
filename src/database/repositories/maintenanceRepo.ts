import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import { DEFAULT_CATEGORIES } from '@/constants';

const ALL_TABLES = [
  'debt_payments',
  'debts',
  'recurring_transactions',
  'goal_contributions',
  'goals',
  'big_purchases',
  'budget_categories',
  'budgets',
  'transactions',
  'categories',
  'accounts',
] as const;

export interface FullDump {
  format: 'finance-helper-backup';
  version: 1;
  exportedAt: string;
  tables: Record<string, Record<string, unknown>[]>;
}

export const maintenanceRepo = {
  /** Wipes all data and re-seeds default categories. */
  async clearAll(): Promise<void> {
    await withDb((db) =>
      db.withTransactionAsync(async () => {
        for (const table of ALL_TABLES) {
          await db.runAsync(`DELETE FROM ${table}`);
        }
        let order = 0;
        for (const cat of DEFAULT_CATEGORIES) {
          await db.runAsync(
            `INSERT INTO categories (id, name, type, icon, color, budget_limit, is_custom, is_archived, sort_order)
             VALUES (?, ?, ?, ?, ?, NULL, 0, 0, ?)`,
            [uid(), cat.name, cat.type, cat.icon, cat.color, order++],
          );
        }
      }),
    );
    invalidateDb();
  },

  /** Full JSON dump of every table (backup / device transfer). */
  exportDump(): Promise<FullDump> {
    return withDb(async (db) => {
      const tables: Record<string, Record<string, unknown>[]> = {};
      for (const table of ALL_TABLES) {
        tables[table] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table}`);
      }
      return {
        format: 'finance-helper-backup' as const,
        version: 1 as const,
        exportedAt: new Date().toISOString(),
        tables,
      };
    });
  },

  /** Validates a parsed JSON value as a dump; returns counts or null. */
  validateDump(data: unknown): { transactions: number; accounts: number; categories: number } | null {
    if (typeof data !== 'object' || data === null) return null;
    const dump = data as Partial<FullDump>;
    if (dump.format !== 'finance-helper-backup' || typeof dump.tables !== 'object' || dump.tables === null) return null;
    const tables = dump.tables;
    for (const t of ['transactions', 'accounts', 'categories']) {
      if (!Array.isArray(tables[t])) return null;
    }
    return {
      transactions: tables['transactions']?.length ?? 0,
      accounts: tables['accounts']?.length ?? 0,
      categories: tables['categories']?.length ?? 0,
    };
  },

  /** Replaces all data with the dump contents (batched in one transaction). */
  async importDump(dump: FullDump): Promise<void> {
    await withDb((db) =>
      db.withTransactionAsync(async () => {
        for (const table of ALL_TABLES) {
          await db.runAsync(`DELETE FROM ${table}`);
        }
        // Insert respecting FK order (reverse of deletion order).
        for (const table of [...ALL_TABLES].reverse()) {
          const rows = dump.tables[table] ?? [];
          for (const row of rows) {
            const keys = Object.keys(row);
            if (keys.length === 0) continue;
            const placeholders = keys.map(() => '?').join(', ');
            await db.runAsync(
              `INSERT OR REPLACE INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`,
              keys.map((k) => row[k] as string | number | null),
            );
          }
        }
      }),
    );
    invalidateDb();
  },
};
