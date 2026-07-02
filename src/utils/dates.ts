export type Lang = 'ru' | 'en';

const MONTHS_GEN: Record<Lang, string[]> = {
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const MONTHS_NOM: Record<Lang, string[]> = {
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const WEEKDAYS: Record<Lang, string[]> = {
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

/** Local date as YYYY-MM-DD. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string): Date {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** YYYY-MM month key of an ISO date. */
export function monthKeyOf(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7);
}

export function shiftMonthKey(key: string, delta: number): string {
  const [y = 0, m = 1] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthRange(key: string): { from: string; to: string } {
  const [y = 0, m = 1] = key.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${key}-01`, to: `${key}-${pad(last)}` };
}

/** "1 июля" or "1 июля 2025" when the year differs from the current one. */
export function formatDateShort(iso: string, lang: Lang): string {
  const d = parseISODate(iso);
  const month = MONTHS_GEN[lang][d.getMonth()] ?? '';
  const year = d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`;
  return lang === 'ru' ? `${d.getDate()} ${month}${year}` : `${month.slice(0, 3)} ${d.getDate()}${year}`;
}

/** "1 июля, вторник". */
export function formatDateFull(iso: string, lang: Lang): string {
  const d = parseISODate(iso);
  const month = MONTHS_GEN[lang][d.getMonth()] ?? '';
  const weekday = WEEKDAYS[lang][d.getDay()] ?? '';
  return lang === 'ru'
    ? `${d.getDate()} ${month}, ${weekday}`
    : `${weekday}, ${month} ${d.getDate()}`;
}

/** "Вторник, 1 июля 2026" — dashboard header. */
export function formatDateHeader(iso: string, lang: Lang): string {
  const d = parseISODate(iso);
  const month = MONTHS_GEN[lang][d.getMonth()] ?? '';
  const weekday = WEEKDAYS[lang][d.getDay()] ?? '';
  const cap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return lang === 'ru'
    ? `${cap}, ${d.getDate()} ${month} ${d.getFullYear()}`
    : `${cap}, ${month} ${d.getDate()}, ${d.getFullYear()}`;
}

/** "Июль 2026" from YYYY-MM (year hidden when current). */
export function formatMonthKey(key: string, lang: Lang, alwaysYear = false): string {
  const [y = 0, m = 1] = key.split('-').map(Number);
  const name = MONTHS_NOM[lang][m - 1] ?? '';
  const year = alwaysYear || y !== new Date().getFullYear() ? ` ${y}` : '';
  return `${name}${year}`;
}

export function monthName(key: string, lang: Lang): string {
  const [, m = 1] = key.split('-').map(Number);
  return MONTHS_NOM[lang][m - 1] ?? '';
}

/** Relative label: Сегодня / Вчера / short date. */
export function formatRelativeDay(iso: string, lang: Lang): string {
  const today = todayISO();
  if (iso === today) return lang === 'ru' ? 'Сегодня' : 'Today';
  if (iso === addDaysISO(today, -1)) return lang === 'ru' ? 'Вчера' : 'Yesterday';
  return formatDateShort(iso, lang);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const ms = parseISODate(toISO).getTime() - parseISODate(fromISO).getTime();
  return Math.round(ms / 86_400_000);
}

export function nextRunAfter(
  iso: string,
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly',
  weekdays?: number[] | null,
): string {
  const d = parseISODate(iso);
  switch (frequency) {
    case 'daily':
      d.setDate(d.getDate() + 1);
      break;
    case 'weekly':
      if (weekdays && weekdays.length > 0) {
        // Advance to the next selected weekday strictly after the given date.
        const set = new Set(weekdays);
        do {
          d.setDate(d.getDate() + 1);
        } while (!set.has(d.getDay()));
        break;
      }
      d.setDate(d.getDate() + 7);
      break;
    case 'monthly': {
      const day = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(day, last));
      break;
    }
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return toISODate(d);
}
