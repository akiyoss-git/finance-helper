import { withDb } from '../client';
import { uid } from '@/utils/uid';
import { invalidateDb } from '@/store/dbVersion';
import type { Account, AccountType, AccountWithBalance } from '@/types';

interface AccountRow {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initial_balance: number;
  color: string;
  icon: string;
  credit_limit: number | null;
  include_in_total: number;
  is_archived: number;
  created_at: string;
  balance?: number;
}

function mapRow(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    currency: row.currency,
    initialBalance: row.initial_balance,
    color: row.color,
    icon: row.icon,
    creditLimit: row.credit_limit,
    includeInTotal: row.include_in_total === 1,
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
  };
}

/** initial_balance + incomes − expenses − outgoing transfers + incoming transfers. */
const BALANCE_SQL = `
  a.initial_balance
  + COALESCE((SELECT SUM(CASE
      WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount
      WHEN t.type = 'expense' AND t.account_id = a.id THEN -t.amount
      WHEN t.type = 'transfer' AND t.account_id = a.id THEN -t.amount
      WHEN t.type = 'transfer' AND t.to_account_id = a.id THEN t.amount
      ELSE 0 END)
    FROM transactions t
    WHERE t.account_id = a.id OR t.to_account_id = a.id), 0) AS balance
`;

export interface AccountInput {
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  color: string;
  icon: string;
  creditLimit: number | null;
  includeInTotal: boolean;
}

export const accountsRepo = {
  list(includeArchived = false): Promise<AccountWithBalance[]> {
    return withDb(async (db) => {
      const rows = await db.getAllAsync<AccountRow>(
        `SELECT a.*, ${BALANCE_SQL} FROM accounts a
         ${includeArchived ? '' : 'WHERE a.is_archived = 0'}
         ORDER BY a.is_archived ASC, a.created_at ASC`,
      );
      return rows.map((r) => ({ ...mapRow(r), balance: r.balance ?? r.initial_balance }));
    });
  },

  getById(id: string): Promise<AccountWithBalance | null> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<AccountRow>(
        `SELECT a.*, ${BALANCE_SQL} FROM accounts a WHERE a.id = ?`,
        [id],
      );
      return row ? { ...mapRow(row), balance: row.balance ?? row.initial_balance } : null;
    });
  },

  totalBalance(): Promise<number> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<{ total: number | null }>(
        `SELECT SUM(balance) AS total FROM (
           SELECT ${BALANCE_SQL} FROM accounts a WHERE a.is_archived = 0 AND a.include_in_total = 1
         )`,
      );
      return row?.total ?? 0;
    });
  },

  async create(input: AccountInput): Promise<string> {
    const id = uid();
    await withDb((db) =>
      db.runAsync(
        `INSERT INTO accounts (id, name, type, currency, initial_balance, color, icon, credit_limit, include_in_total, is_archived, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [id, input.name, input.type, input.currency, input.initialBalance, input.color, input.icon,
          input.creditLimit, input.includeInTotal ? 1 : 0, new Date().toISOString()],
      ),
    );
    invalidateDb();
    return id;
  },

  async update(id: string, input: AccountInput): Promise<void> {
    await withDb((db) =>
      db.runAsync(
        `UPDATE accounts SET name = ?, type = ?, currency = ?, initial_balance = ?, color = ?, icon = ?, credit_limit = ?, include_in_total = ? WHERE id = ?`,
        [input.name, input.type, input.currency, input.initialBalance, input.color, input.icon,
          input.creditLimit, input.includeInTotal ? 1 : 0, id],
      ),
    );
    invalidateDb();
  },

  async setArchived(id: string, archived: boolean): Promise<void> {
    await withDb((db) => db.runAsync('UPDATE accounts SET is_archived = ? WHERE id = ?', [archived ? 1 : 0, id]));
    invalidateDb();
  },

  transactionCount(id: string): Promise<number> {
    return withDb(async (db) => {
      const row = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM transactions WHERE account_id = ? OR to_account_id = ?',
        [id, id],
      );
      return row?.n ?? 0;
    });
  },

  /** Deletes only when the account has no transactions. Returns false otherwise. */
  async deleteIfEmpty(id: string): Promise<boolean> {
    if ((await this.transactionCount(id)) > 0) return false;
    await withDb((db) => db.runAsync('DELETE FROM accounts WHERE id = ?', [id]));
    invalidateDb();
    return true;
  },
};
