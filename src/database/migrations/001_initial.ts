import type { SQLiteDatabase } from 'expo-sqlite';
import { uid } from '@/utils/uid';
import { DEFAULT_CATEGORIES } from '@/constants';

export async function up(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('cash','card','deposit','credit','ewallet')),
      currency TEXT NOT NULL,
      initial_balance INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      credit_limit INTEGER,
      include_in_total INTEGER NOT NULL DEFAULT 1,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income','expense')),
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      budget_limit INTEGER,
      is_custom INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('income','expense','transfer')),
      amount INTEGER NOT NULL,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      to_account_id TEXT REFERENCES accounts(id),
      category_id TEXT REFERENCES categories(id),
      date TEXT NOT NULL,
      comment TEXT,
      recurring_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_type_date ON transactions(type, date);

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL UNIQUE,
      planned_income INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budget_categories (
      id TEXT PRIMARY KEY,
      budget_id TEXT NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES categories(id),
      percent REAL,
      limit_amount INTEGER NOT NULL DEFAULT 0,
      UNIQUE (budget_id, category_id)
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      target_amount INTEGER NOT NULL,
      saved_amount INTEGER NOT NULL DEFAULT 0,
      target_date TEXT,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','paused')),
      comment TEXT,
      photo_uri TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goal_contributions (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      transaction_id TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal ON goal_contributions(goal_id);

    CREATE TABLE IF NOT EXISTS big_purchases (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      cost INTEGER NOT NULL,
      saved_amount INTEGER NOT NULL DEFAULT 0,
      purchase_date TEXT,
      priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
      status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','completed','cancelled')),
      comment TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recurring_transactions (
      id TEXT PRIMARY KEY,
      template_type TEXT NOT NULL CHECK (template_type IN ('income','expense')),
      amount INTEGER NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      account_id TEXT NOT NULL REFERENCES accounts(id),
      frequency TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly','yearly')),
      next_run_date TEXT NOT NULL,
      comment TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS debts (
      id TEXT PRIMARY KEY,
      direction TEXT NOT NULL CHECK (direction IN ('owed_to_me','i_owe')),
      counterparty TEXT NOT NULL,
      amount INTEGER NOT NULL,
      remaining_amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','partial','closed')),
      comment TEXT
    );

    CREATE TABLE IF NOT EXISTS debt_payments (
      id TEXT PRIMARY KEY,
      debt_id TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_debt_payments_debt ON debt_payments(debt_id);
  `);

  // Seed default categories once.
  const existing = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM categories');
  if ((existing?.n ?? 0) === 0) {
    let order = 0;
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        `INSERT INTO categories (id, name, type, icon, color, budget_limit, is_custom, is_archived, sort_order)
         VALUES (?, ?, ?, ?, ?, NULL, 0, 0, ?)`,
        [uid(), cat.name, cat.type, cat.icon, cat.color, order++],
      );
    }
  }
}
