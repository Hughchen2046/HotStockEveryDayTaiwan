/**
 * 📥 TWSE 歷史資料預取腳本
 * 用途：一次性下載最近 N 年每日成交量前20名資料，儲存到 server/db.json
 * 執行：npx tsx scripts/prefetch-history.ts
 *      npx tsx scripts/prefetch-history.ts --years 3   (指定年數，預設 5)
 *      npx tsx scripts/prefetch-history.ts --from 20210101 --to 20251231  (指定範圍)
 */

import fs from 'node:fs';
import path from 'node:path';

// ── 設定 ──────────────────────────────────────────────────────────────────────
const DB_PATH = path.join(process.cwd(), 'server', 'db.json');
const DELAY_MS = 600;          // TWSE 每次請求間隔 (ms)，建議 >= 500
const SAVE_EVERY = 10;         // 每幾筆存一次 db.json
const DEFAULT_YEARS = 5;

// ── 型別 ──────────────────────────────────────────────────────────────────────
interface StockRecord {
  rank: number; code: string; name: string;
  tradeVolume: string; transaction: string;
  openingPrice: string; highestPrice: string;
  lowestPrice: string; closingPrice: string;
  dir: string; change: string;
  lastBestBidPrice: string; lastBestAskPrice: string;
}
interface DayData {
  date: string; title: string;
  records: StockRecord[]; fetchedAt: string;
}
type DbCache = Record<string, DayData>;

// ── 工具函式 ──────────────────────────────────────────────────────────────────
function readCache(): DbCache {
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); }
  catch { return {}; }
}

function writeCache(cache: DbCache): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8');
}

function toYYYYMMDD(d: Date): string {
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}

function getTradingDates(fromStr: string, toStr: string): string[] {
  const from = new Date(+fromStr.slice(0,4), +fromStr.slice(4,6)-1, +fromStr.slice(6,8));
  const to   = new Date(+toStr.slice(0,4),   +toStr.slice(4,6)-1,   +toStr.slice(6,8));
  const dates: string[] = [];
  const cur = new Date(from);
  while (cur <= to) {
    if (cur.getDay() !== 0 && cur.getDay() !== 6) dates.push(toYYYYMMDD(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} 秒`;
  const m = Math.floor(s / 60), r = s % 60;
  return `${m} 分 ${r} 秒`;
}

// ── TWSE 抓取 ─────────────────────────────────────────────────────────────────
async function fetchDate(date: string): Promise<DayData | null> {
  const url = `https://www.twse.com.tw/exchangeReport/MI_INDEX20?response=json&date=${date}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const json = await res.json() as Record<string, unknown>;
    if (json['stat'] !== 'OK') return null;
    const raw = json['data'] as string[][];
    if (!raw || raw.length === 0) return null;

    const records: StockRecord[] = raw.map(row => ({
      rank:             parseInt(row[0], 10) || 0,
      code:             row[1]?.trim() ?? '',
      name:             row[2]?.trim() ?? '',
      tradeVolume:      (row[3] ?? '').replace(/,/g, ''),
      transaction:      (row[4] ?? '').replace(/,/g, ''),
      openingPrice:     row[5]?.trim() ?? '',
      highestPrice:     row[6]?.trim() ?? '',
      lowestPrice:      row[7]?.trim() ?? '',
      closingPrice:     row[8]?.trim() ?? '',
      dir:              stripHtml(row[9] ?? ''),
      change:           row[10]?.trim() ?? '',
      lastBestBidPrice: row[11]?.trim() ?? '',
      lastBestAskPrice: row[12]?.trim() ?? '',
    }));

    return { date, title: String(json['title'] ?? ''), records, fetchedAt: new Date().toISOString() };
  } catch {
    return null;
  }
}

// ── 進度條 ────────────────────────────────────────────────────────────────────
function renderProgress(done: number, total: number, fetched: number, skipped: number, errors: number, elapsed: number) {
  const pct = total > 0 ? Math.round(done / total * 100) : 0;
  const barLen = 30;
  const filled = Math.round(pct / 100 * barLen);
  const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
  const remaining = total - done;
  const eta = done > 0 ? fmtTime((elapsed / done) * remaining) : '計算中...';
  process.stdout.write(
    `\r[${bar}] ${pct}%  ` +
    `✅${fetched} 📅${skipped}非交易 ❌${errors}錯  ` +
    `剩餘 ${remaining} 筆  ETA: ${eta}   `
  );
}

// ── 主程式 ────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const yearsIdx = args.indexOf('--years');
const fromIdx  = args.indexOf('--from');
const toIdx    = args.indexOf('--to');

const years  = yearsIdx  >= 0 ? parseInt(args[yearsIdx + 1]) : DEFAULT_YEARS;
const today  = new Date();
const fromDate = fromIdx >= 0
  ? args[fromIdx + 1]
  : toYYYYMMDD(new Date(today.getFullYear() - years, today.getMonth(), today.getDate()));
const toDate   = toIdx   >= 0 ? args[toIdx + 1] : toYYYYMMDD(today);

console.log('');
console.log('╔══════════════════════════════════════════════════════╗');
console.log('║       TWSE 歷史資料預取工具  (MI_INDEX20)            ║');
console.log('╚══════════════════════════════════════════════════════╝');
console.log(`📅 範圍: ${fromDate} ～ ${toDate}`);

const allDates   = getTradingDates(fromDate, toDate);
const cache      = readCache();
const uncached   = allDates.filter(d => !cache[d]);
const alreadyCached = allDates.length - uncached.length;

console.log(`📊 週一~週五共 ${allDates.length} 天  |  已快取 ${alreadyCached} 天  |  待下載 ${uncached.length} 天`);
console.log(`⏱  預計時間: 約 ${fmtTime(uncached.length * DELAY_MS)}`);
console.log(`💾 儲存位置: ${DB_PATH}`);
console.log('');

if (uncached.length === 0) {
  console.log('🎉 全部資料已快取，無需下載！');
  process.exit(0);
}

// 優雅中斷
process.on('SIGINT', () => {
  console.log('\n\n⚠️  中斷！已下載的資料已存入 db.json，下次執行將繼續未完成的部分。');
  process.exit(0);
});

let fetched = 0, skipped = 0, errors = 0;
const startTime = Date.now();
const updatedCache = { ...cache };

for (let i = 0; i < uncached.length; i++) {
  const date = uncached[i];

  try {
    const data = await fetchDate(date);
    if (data) {
      updatedCache[date] = data;
      fetched++;
    } else {
      skipped++; // 假日 or 非交易日
    }
  } catch {
    errors++;
  }

  const done = fetched + skipped + errors;
  renderProgress(done, uncached.length, fetched, skipped, errors, Date.now() - startTime);

  // 定期存檔
  if (done % SAVE_EVERY === 0) writeCache(updatedCache);

  // 最後一筆
  if (i === uncached.length - 1) writeCache(updatedCache);

  // 限速
  if (i < uncached.length - 1) {
    await new Promise(r => setTimeout(r, DELAY_MS));
  }
}

const elapsed = Date.now() - startTime;
console.log('');
console.log('');
console.log('╔══════════════════════════════════════════════════════╗');
console.log(`║  ✅ 完成！耗時 ${fmtTime(elapsed).padEnd(10)}                         ║`);
console.log(`║  📥 下載: ${String(fetched).padEnd(6)} 筆 有效資料               ║`);
console.log(`║  📅 略過: ${String(skipped).padEnd(6)} 筆 (假日/非交易日)         ║`);
console.log(`║  ❌ 錯誤: ${String(errors).padEnd(6)} 筆                          ║`);
console.log(`║  💾 資料庫: ${String(Object.keys(updatedCache).length).padEnd(5)} 天 儲存於 db.json           ║`);
console.log('╚══════════════════════════════════════════════════════╝');
