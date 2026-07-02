import type { SQLiteDatabase } from 'expo-sqlite';
import { up as initial } from './001_initial';
import { up as recurringWeekdays } from './002_recurring_weekdays';
import { up as renameSavings } from './003_rename_savings';
import { up as creditFields } from './004_credit_fields';
import { up as mobileCategory } from './005_mobile_category';

export interface Migration {
  version: number;
  up: (db: SQLiteDatabase) => Promise<void>;
}

/** Ordered, idempotent migrations applied by PRAGMA user_version. */
export const migrations: Migration[] = [
  { version: 1, up: initial },
  { version: 2, up: recurringWeekdays },
  { version: 3, up: renameSavings },
  { version: 4, up: creditFields },
  { version: 5, up: mobileCategory },
];
