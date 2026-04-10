import fs from 'node:fs';
import path from 'node:path';
import type { DbCache, DayData, StockRecord } from '../types.js';

const DB_PATH = path.join(process.cwd(), 'server', 'db.json');

export function readCache(): DbCache {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as DbCache;
  } catch {
    return {};
  }
}

export function writeCache(cache: DbCache): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8');
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

function removeCommas(str: string): string {
  return str.replace(/,/g, '');
}

export async function fetchFromTWSE(date: string): Promise<DayData | null> {
  await new Promise(resolve => setTimeout(resolve, 1000));

  const url = `https://www.twse.com.tw/exchangeReport/MI_INDEX20?response=json&date=${date}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;

    const json = await res.json() as Record<string, unknown>;

    if (json['stat'] !== 'OK') return null;

    const rawData = json['data'] as string[][] | undefined;
    if (!rawData || rawData.length === 0) return null;

    const title = (json['title'] as string) ?? '';

    const records: StockRecord[] = rawData.map((row) => ({
      rank: parseInt(row[0], 10) || 0,
      code: row[1]?.trim() ?? '',
      name: row[2]?.trim() ?? '',
      tradeVolume: removeCommas(row[3] ?? ''),
      transaction: removeCommas(row[4] ?? ''),
      openingPrice: row[5]?.trim() ?? '',
      highestPrice: row[6]?.trim() ?? '',
      lowestPrice: row[7]?.trim() ?? '',
      closingPrice: row[8]?.trim() ?? '',
      dir: stripHtml(row[9] ?? ''),
      change: row[10]?.trim() ?? '',
      lastBestBidPrice: row[11]?.trim() ?? '',
      lastBestAskPrice: row[12]?.trim() ?? '',
    }));

    return {
      date,
      title,
      records,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error(`[TWSE] Failed to fetch date ${date}:`, err);
    return null;
  }
}

export function getCachedRange(dates: string[]): DayData[] {
  const cache = readCache();
  return dates
    .map(d => cache[d])
    .filter((d): d is DayData => d !== null && d !== undefined);
}

/** Returns the latest YYYYMMDD key present in db.json, or null if cache is empty. */
export function getLastCachedDate(): string | null {
  const cache = readCache();
  const keys = Object.keys(cache);
  if (keys.length === 0) return null;
  return keys.sort().at(-1)!;
}

/**
 * Returns all weekday (Mon–Fri) dates between fromDate and toDate inclusive.
 * Both params are YYYYMMDD strings.
 */
export function getTradingDatesBetween(fromDate: string, toDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(
    `${fromDate.slice(0, 4)}-${fromDate.slice(4, 6)}-${fromDate.slice(6, 8)}`
  );
  const end = new Date(
    `${toDate.slice(0, 4)}-${toDate.slice(4, 6)}-${toDate.slice(6, 8)}`
  );
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const d = String(cur.getDate()).padStart(2, '0');
      dates.push(`${y}${m}${d}`);
    }
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}


export async function getDayData(date: string): Promise<DayData | null> {
  const cache = readCache();
  if (cache[date]) {
    return cache[date];
  }

  const data = await fetchFromTWSE(date);
  if (data) {
    cache[date] = data;
    writeCache(cache);
  }
  return data;
}

export async function getMultipleDays(dates: string[]): Promise<DayData[]> {
  // Before anything, check if the latest requested date is beyond the cache.
  // If so, fill the gap so we don't miss recent trading days.
  const sortedRequested = [...dates].sort();
  const latestRequested = sortedRequested.at(-1);
  const lastCached = getLastCachedDate();

  if (latestRequested && lastCached && latestRequested > lastCached) {
    // Fill gap: from day-after-lastCached to latestRequested
    const afterLast = new Date(
      `${lastCached.slice(0, 4)}-${lastCached.slice(4, 6)}-${lastCached.slice(6, 8)}`
    );
    afterLast.setDate(afterLast.getDate() + 1);
    const fromStr = `${afterLast.getFullYear()}${String(afterLast.getMonth() + 1).padStart(2, '0')}${String(afterLast.getDate()).padStart(2, '0')}`;
    const gapDates = getTradingDatesBetween(fromStr, latestRequested);
    if (gapDates.length > 0) {
      console.log(`[getMultipleDays] Gap detected — fetching ${gapDates.length} date(s) up to ${latestRequested}`);
      for (const d of gapDates) {
        await getDayData(d); // handles cache check + write internally
      }
    }
  }

  const cache = readCache();

  // Separate cached vs uncached dates
  const cachedResults: { date: string; data: DayData }[] = [];
  const uncachedDates: string[] = [];

  for (const date of dates) {
    if (cache[date]) {
      cachedResults.push({ date, data: cache[date] });
    } else {
      uncachedDates.push(date);
    }
  }

  // Fetch any still-uncached dates sequentially (respect TWSE rate limit)
  const newCache = { ...cache };
  for (const date of uncachedDates) {
    const data = await fetchFromTWSE(date);
    if (data) {
      newCache[date] = data;
      cachedResults.push({ date, data });
    }
  }

  // Save updated cache once
  if (uncachedDates.length > 0) {
    writeCache(newCache);
  }

  // Return in original date order
  const resultMap = new Map(cachedResults.map(r => [r.date, r.data]));
  return dates.map(d => resultMap.get(d)).filter((d): d is DayData => d !== null && d !== undefined);
}
