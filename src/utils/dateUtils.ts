export function toROCDateString(yyyymmdd: string): string {
  const year = parseInt(yyyymmdd.slice(0, 4)) - 1911;
  const month = yyyymmdd.slice(4, 6);
  const day = yyyymmdd.slice(6, 8);
  return year + '年' + month + '月' + day + '日';
}

export function todayYYYYMMDD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + m + day;
}

export function formatVolume(vol: string): string {
  const n = parseInt(vol.replace(/,/g, ''));
  if (isNaN(n)) return vol;
  if (n >= 100000000) return (n / 100000000).toFixed(2) + '億';
  if (n >= 10000) return (n / 10000).toFixed(1) + '萬';
  return vol;
}

export function periodLabel(period: string): string {
  const map: Record<string, string> = {
    day: '日',
    week: '週',
    month: '月',
    quarter: '季',
    year: '年',
  };
  return map[period] || period;
}

// ── date range helpers (client-side mirror of server/utils/dates.ts) ──────────

function isWeekday(date: Date): boolean {
  const d = date.getDay();
  return d !== 0 && d !== 6;
}

function parseYYYYMMDD(yyyymmdd: string): Date {
  const year = parseInt(yyyymmdd.slice(0, 4), 10);
  const month = parseInt(yyyymmdd.slice(4, 6), 10) - 1;
  const day = parseInt(yyyymmdd.slice(6, 8), 10);
  return new Date(year, month, day);
}

export function toYYYYMMDD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function getTradingDates(startDate: string, endDate: string): string[] {
  const result: string[] = [];
  const start = parseYYYYMMDD(startDate);
  const end = parseYYYYMMDD(endDate);
  const current = new Date(start);
  while (current <= end) {
    if (isWeekday(current)) result.push(toYYYYMMDD(current));
    current.setDate(current.getDate() + 1);
  }
  return result;
}

export function getWeekDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const dayOfWeek = ref.getDay();
  const monday = new Date(ref);
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  monday.setDate(ref.getDate() + diffToMonday);
  return getTradingDates(toYYYYMMDD(monday), toYYYYMMDD(ref));
}

export function getMonthDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const startOfMonth = new Date(ref.getFullYear(), ref.getMonth(), 1);
  return getTradingDates(toYYYYMMDD(startOfMonth), toYYYYMMDD(ref));
}

// Sample 1 trading day per week (last available weekday of each Mon-Fri block)
function sampleWeekly(dates: string[]): string[] {
  if (dates.length === 0) return [];
  const weeks = new Map<string, string>();
  for (const d of dates) {
    const date = parseYYYYMMDD(d);
    // ISO week key: year + week number
    const jan1 = new Date(date.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((date.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
    const key = `${date.getFullYear()}-${String(weekNum).padStart(2, '0')}`;
    weeks.set(key, d); // overwrite keeps last (latest) day of each week
  }
  return Array.from(weeks.values()).sort();
}

export function getQuarterDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const quarterStartMonth = Math.floor(ref.getMonth() / 3) * 3;
  const startOfQuarter = new Date(ref.getFullYear(), quarterStartMonth, 1);
  const all = getTradingDates(toYYYYMMDD(startOfQuarter), toYYYYMMDD(ref));
  // Sample weekly if more than 30 dates to avoid timeouts
  return all.length > 30 ? sampleWeekly(all) : all;
}

export function getYearDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const startOfYear = new Date(ref.getFullYear(), 0, 1);
  const all = getTradingDates(toYYYYMMDD(startOfYear), toYYYYMMDD(ref));
  // Always sample weekly for year to keep max ~52 requests
  return sampleWeekly(all);
}

// ── period-selector helpers ───────────────────────────────────────────────────

// Available years (current year + last 5)
export function getAvailableYears(): number[] {
  const cur = new Date().getFullYear();
  return Array.from({ length: 6 }, (_, i) => cur - i);
}

// Get ISO week number for a date
export function getISOWeekNum(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export interface WeekEntry {
  weekNum: number;
  startDate: string; // YYYYMMDD (Monday)
  endDate: string;   // YYYYMMDD (Friday or today if current week)
  label: string;     // e.g. "第 15 週（04/06 ～ 04/10）"
}

// Get all weeks in a year up to today (if current year)
export function getWeeksInYear(year: number): WeekEntry[] {
  const weeks: WeekEntry[] = [];
  const today = new Date();

  // Find Monday of week 1 (the week containing Jan 4)
  const jan4 = new Date(year, 0, 4);
  const dayOfWeek = jan4.getDay() || 7;
  const weekOneMonday = new Date(jan4);
  weekOneMonday.setDate(jan4.getDate() - (dayOfWeek - 1));

  let weekNum = 1;
  const cur = new Date(weekOneMonday);

  while (true) {
    const friday = new Date(cur);
    friday.setDate(cur.getDate() + 4);

    if (cur.getFullYear() > year) break;
    if (cur > today) break;

    const startStr = toYYYYMMDD(cur);
    const endDate = friday <= today ? friday : today;
    const endStr = toYYYYMMDD(endDate);

    const sm = String(cur.getMonth() + 1).padStart(2, '0');
    const sd = String(cur.getDate()).padStart(2, '0');
    const em = String(friday.getMonth() + 1).padStart(2, '0');
    const ed = String(friday.getDate()).padStart(2, '0');
    const label = `第 ${weekNum} 週（${sm}/${sd} ～ ${em}/${ed}）`;

    weeks.push({ weekNum, startDate: startStr, endDate: endStr, label });

    cur.setDate(cur.getDate() + 7);
    weekNum++;
  }

  return weeks;
}

// Get last day of a month (capped at today)
export function getLastDayOfMonth(year: number, month: number): string {
  const today = new Date();
  const lastDay = new Date(year, month, 0);
  const cap = lastDay < today ? lastDay : today;
  return toYYYYMMDD(cap);
}

// Get last day of a quarter (capped at today)
export function getLastDayOfQuarter(year: number, quarter: number): string {
  return getLastDayOfMonth(year, quarter * 3);
}

// Get last day of a year (capped at today)
export function getLastDayOfYear(year: number): string {
  return getLastDayOfMonth(year, 12);
}
