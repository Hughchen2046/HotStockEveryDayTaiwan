import { getDayData, readCache, getLastCachedDate, getTradingDatesBetween } from './twse.js';

interface PrefetchStatus {
  running: boolean;
  total: number;
  done: number;
  errors: number;
  skipped: number;
  startedAt: string | null;
}

const status: PrefetchStatus = {
  running: false,
  total: 0,
  done: 0,
  errors: 0,
  skipped: 0,
  startedAt: null,
};

export function getPrefetchStatus(): PrefetchStatus {
  return { ...status };
}

function get5YearTradingDates(): string[] {
  const dates: string[] = [];
  const today = new Date();
  const fiveYearsAgo = new Date(today);
  fiveYearsAgo.setFullYear(today.getFullYear() - 5);

  const cur = new Date(fiveYearsAgo);
  while (cur <= today) {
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

const DELAY_MS = 500; // 500ms between TWSE requests

/**
 * Incremental sync: checks db.json for the latest cached date, then fills
 * in all missing weekday dates up to today. Runs before startPrefetch so
 * recent data is always up-to-date even if historical backfill is incomplete.
 */
export async function syncIncrementalUpdate(): Promise<void> {
  const lastDate = getLastCachedDate();

  if (!lastDate) {
    console.log('[Sync] db.json is empty — skipping incremental sync (full prefetch will run).');
    return;
  }

  const today = new Date();
  const todayStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;

  if (todayStr <= lastDate) {
    console.log(`[Sync] Cache already up to date (last cached: ${lastDate}).`);
    return;
  }

  // Start from the day AFTER the last cached date
  const afterLast = new Date(
    `${lastDate.slice(0, 4)}-${lastDate.slice(4, 6)}-${lastDate.slice(6, 8)}`
  );
  afterLast.setDate(afterLast.getDate() + 1);
  const fromStr = `${afterLast.getFullYear()}${String(afterLast.getMonth() + 1).padStart(2, '0')}${String(afterLast.getDate()).padStart(2, '0')}`;

  const missingDates = getTradingDatesBetween(fromStr, todayStr);
  const cache = readCache();
  const toFetch = missingDates.filter(d => !cache[d]);

  if (toFetch.length === 0) {
    console.log('[Sync] No new dates to fetch.');
    return;
  }

  console.log(`[Sync] Filling gap: ${toFetch.length} new trading day(s) from ${toFetch[0]} → ${toFetch[toFetch.length - 1]}`);

  for (const date of toFetch) {
    await getDayData(date);
    await new Promise(r => setTimeout(r, DELAY_MS));
  }

  console.log('[Sync] Incremental sync complete.');
}

export async function startPrefetch(): Promise<void> {
  if (status.running) return;

  const allDates = get5YearTradingDates();
  const cache = readCache();
  const uncached = allDates.filter(d => !cache[d]);

  if (uncached.length === 0) {
    console.log('[Prefetch] All 5-year data already cached.');
    return;
  }

  status.running = true;
  status.total = uncached.length;
  status.done = 0;
  status.errors = 0;
  status.skipped = allDates.length - uncached.length;
  status.startedAt = new Date().toISOString();

  console.log(`[Prefetch] Start — ${uncached.length} dates to fetch (${status.skipped} already cached)`);

  for (const date of uncached) {
    try {
      const data = await getDayData(date);
      if (data) {
        status.done++;
      } else {
        // Holiday / non-trading day — mark as skipped, not error
        status.skipped++;
      }
      // Add delay only between actual TWSE fetch calls
      await new Promise(r => setTimeout(r, DELAY_MS));
    } catch {
      status.errors++;
    }

    const completed = status.done + status.errors;
    if (completed > 0 && completed % 20 === 0) {
      const remaining = status.total - completed;
      console.log(`[Prefetch] ${status.done} done / ${status.errors} errors / ${remaining} remaining`);
    }
  }

  status.running = false;
  console.log(`[Prefetch] Complete — ${status.done} fetched, ${status.skipped} skipped, ${status.errors} errors`);
}
