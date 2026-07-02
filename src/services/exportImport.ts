import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { transactionsRepo } from '@/database/repositories/transactionsRepo';
import { maintenanceRepo, FullDump } from '@/database/repositories/maintenanceRepo';

function csvEscape(value: string | number | null): string {
  if (value === null) return '';
  const s = String(value);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeAndGet(name: string, content: string): File {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  return file;
}

/** Exports all transactions as CSV and opens the share sheet. */
export async function exportCSV(): Promise<void> {
  const rows = await transactionsRepo.list({ limit: 1_000_000, offset: 0 });
  const header = 'id,type,amount,date,category,account,to_account,comment';
  const lines = rows.map((r) =>
    [
      r.id,
      r.type,
      (r.amount / 100).toFixed(2),
      r.date,
      csvEscape(r.categoryName),
      csvEscape(r.accountName),
      csvEscape(r.toAccountName),
      csvEscape(r.comment),
    ].join(','),
  );
  const file = writeAndGet(`operations-${Date.now()}.csv`, '﻿' + [header, ...lines].join('\n'));
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv' });
}

/** Exports the full DB dump as JSON and opens the share sheet. */
export async function exportJSON(): Promise<void> {
  const dump = await maintenanceRepo.exportDump();
  const file = writeAndGet(`finance-backup-${Date.now()}.json`, JSON.stringify(dump));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
}

export interface ImportPreview {
  dump: FullDump;
  transactions: number;
  accounts: number;
  categories: number;
}

/** Opens the document picker, validates the JSON dump, returns a preview (or null on cancel/invalid). */
export async function pickImportFile(): Promise<ImportPreview | null | 'invalid'> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  try {
    const file = new File(asset.uri);
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    const counts = maintenanceRepo.validateDump(parsed);
    if (!counts) return 'invalid';
    return { dump: parsed as FullDump, ...counts };
  } catch {
    return 'invalid';
  }
}

export async function applyImport(preview: ImportPreview): Promise<void> {
  await maintenanceRepo.importDump(preview.dump);
}
