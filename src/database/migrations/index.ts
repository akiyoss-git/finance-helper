import type { SQLiteDatabase } from 'expo-sqlite';
import { up as initial } from './001_initial';

export interface Migration {
  version: number;
  up: (db: SQLiteDatabase) => Promise<void>;
}

/** Ordered, idempotent migrations applied by PRAGMA user_version. */
export const migrations: Migration[] = [{ version: 1, up: initial }];
