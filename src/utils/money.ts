const THIN_SPACE = ' ';

/** Formats an integer amount in minor units (kopecks) as "1 240,50". */
export function formatAmount(minor: number): string {
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const units = Math.trunc(abs / 100);
  const cents = abs % 100;
  const grouped = units
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
  const fraction = cents === 0 ? '' : `,${cents.toString().padStart(2, '0')}`;
  return `${negative ? '−' : ''}${grouped}${fraction}`;
}

export interface FormatMoneyOptions {
  /** Prefix "+" for positive amounts (negatives always show "−"). */
  explicitPlus?: boolean;
  /** Hide currency symbol. */
  bare?: boolean;
}

export function formatMoney(minor: number, symbol: string, opts: FormatMoneyOptions = {}): string {
  const plus = opts.explicitPlus && minor > 0 ? '+' : '';
  const body = formatAmount(minor);
  return opts.bare ? `${plus}${body}` : `${plus}${body}${THIN_SPACE}${symbol}`;
}

/** Parses user input like "1 240,50" or "1240.5" into minor units. Returns null when invalid. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[\s  ]/g, '').replace(',', '.');
  if (cleaned === '' || cleaned === '.') return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const value = Number.parseFloat(cleaned);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

/** Formats keypad-entered raw string ("1240,5") for display while typing. */
export function formatTyping(raw: string): string {
  if (raw === '') return '0';
  const [int = '', frac] = raw.split(',');
  const grouped = (int === '' ? '0' : int).replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
  return frac === undefined ? grouped : `${grouped},${frac}`;
}
