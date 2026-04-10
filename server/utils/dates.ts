function isWeekday(date: Date): boolean {
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

function parseYYYYMMDD(yyyymmdd: string): Date {
  const year = parseInt(yyyymmdd.slice(0, 4), 10);
  const month = parseInt(yyyymmdd.slice(4, 6), 10) - 1;
  const day = parseInt(yyyymmdd.slice(6, 8), 10);
  return new Date(year, month, day);
}

function toYYYYMMDD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function getTradingDates(startDate: string, endDate: string): string[] {
  const result: string[] = [];
  const start = parseYYYYMMDD(startDate);
  const end = parseYYYYMMDD(endDate);
  const current = new Date(start);

  while (current <= end) {
    if (isWeekday(current)) {
      result.push(toYYYYMMDD(current));
    }
    current.setDate(current.getDate() + 1);
  }
  return result;
}

export function toROCDateString(yyyymmdd: string): string {
  const year = parseInt(yyyymmdd.slice(0, 4), 10) - 1911;
  const month = yyyymmdd.slice(4, 6);
  const day = yyyymmdd.slice(6, 8);
  return `${year}年${month}月${day}日`;
}

export function fromROCDateString(rocStr: string): string {
  const match = rocStr.match(/(\d+)年(\d+)月(\d+)日/);
  if (!match) throw new Error(`Invalid ROC date string: ${rocStr}`);
  const year = parseInt(match[1], 10) + 1911;
  const month = match[2].padStart(2, '0');
  const day = match[3].padStart(2, '0');
  return `${year}${month}${day}`;
}

export function getWeekDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  // Find Monday of this week
  const dayOfWeek = ref.getDay(); // 0=Sun, 1=Mon, ...
  const monday = new Date(ref);
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  monday.setDate(ref.getDate() + diffToMonday);

  return getTradingDates(toYYYYMMDD(monday), toYYYYMMDD(ref));
}

export function getMonthDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const startOfMonth = new Date(year, month, 1);
  const endOfMonth = new Date(ref);

  return getTradingDates(toYYYYMMDD(startOfMonth), toYYYYMMDD(endOfMonth));
}

export function getQuarterDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const month = ref.getMonth(); // 0-indexed
  const quarterStartMonth = Math.floor(month / 3) * 3;
  const startOfQuarter = new Date(ref.getFullYear(), quarterStartMonth, 1);

  return getTradingDates(toYYYYMMDD(startOfQuarter), toYYYYMMDD(ref));
}

export function getYearDates(referenceDate?: string): string[] {
  const ref = referenceDate ? parseYYYYMMDD(referenceDate) : new Date();
  const startOfYear = new Date(ref.getFullYear(), 0, 1);

  return getTradingDates(toYYYYMMDD(startOfYear), toYYYYMMDD(ref));
}
