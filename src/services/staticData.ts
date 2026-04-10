import type { DayData } from '../types/stock';

type DbCache = Record<string, DayData>;

let dbCache: DbCache | null = null;

async function loadDb(): Promise<DbCache> {
  if (dbCache) return dbCache;
  const base = import.meta.env.BASE_URL ?? '/';
  const url = base.endsWith('/') ? `${base}db.json` : `${base}/db.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('無法載入資料庫，請確認 public/db.json 存在');
  dbCache = await res.json() as DbCache;
  return dbCache;
}

export async function staticGetDayData(date: string): Promise<DayData | null> {
  const db = await loadDb();
  return db[date] ?? null;
}

export async function staticGetRange(dates: string[]): Promise<DayData[]> {
  const db = await loadDb();
  return dates.map(d => db[d]).filter((d): d is DayData => d !== null && d !== undefined);
}

export async function staticGetAllDates(): Promise<string[]> {
  const db = await loadDb();
  return Object.keys(db).sort();
}
