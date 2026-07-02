import * as SQLite from 'expo-sqlite';
import { migrations } from './migrations';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('finance.db');
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  for (const migration of migrations) {
    if (migration.version > version) {
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        await db.execAsync(`PRAGMA user_version = ${migration.version}`);
      });
      version = migration.version;
    }
  }
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = open();
  return dbPromise;
}

let queueTail: Promise<unknown> = Promise.resolve();

/**
 * Runs a DB operation on the shared connection, serialized with every other
 * operation. expo-sqlite crashes with "Cannot use shared object that was
 * already released" when statements are prepared concurrently on one
 * connection, so all repository access goes through this queue.
 *
 * Never call withDb from inside another withDb callback — compose at the
 * repository-method level instead (sequential awaits are fine).
 */
export function withDb<T>(op: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const result = queueTail.then(() => getDb()).then(op);
  queueTail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/** Drops the cached connection (used after a full data wipe/restore). */
export function resetDbConnection(): void {
  dbPromise = null;
}
