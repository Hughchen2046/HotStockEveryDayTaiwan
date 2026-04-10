import { formatVolume, periodLabel } from '../utils/dateUtils';
import type { DayData, PeriodType } from '../types/stock';

interface Props {
  data: DayData | null;
  multiData: DayData[];
  period: PeriodType;
}

function parseVol(vol: string): number {
  const n = parseInt(vol.replace(/,/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

function generateDayComment(data: DayData): string[] {
  const { records } = data;
  if (!records.length) return ['本日查無成交資料。'];

  const lines: string[] = [];

  // Total volume of top 20
  const totalVol = records.reduce((s, r) => s + parseVol(r.tradeVolume), 0);

  // Top 1 by volume
  const top1 = records[0];
  lines.push(
    `本日成交量龍頭為 ${top1.name}（${top1.code}），` +
      `成交量達 ${formatVolume(top1.tradeVolume)} 股，` +
      `收盤價 ${top1.closingPrice} 元` +
      (top1.dir && top1.change ? `，${top1.dir}${top1.change} 元` : '') +
      '。'
  );

  // Market breadth
  const upCount = records.filter((r) => r.dir.includes('+') || r.dir.includes('▲')).length;
  const downCount = records.filter((r) => r.dir.includes('-') || r.dir.includes('▽')).length;
  const flatCount = records.length - upCount - downCount;
  const sentiment =
    upCount > downCount
      ? '整體市場偏多，買氣較強'
      : downCount > upCount
      ? '整體市場偏空，賣壓較重'
      : '多空拉鋸，市場方向尚不明朗';
  lines.push(
    `前二十名中，上漲 ${upCount} 檔、下跌 ${downCount} 檔、平盤 ${flatCount} 檔。` +
      `${sentiment}。`
  );

  // Capital concentration
  const top3Vol = records.slice(0, 3).reduce((s, r) => s + parseVol(r.tradeVolume), 0);
  const concentration = totalVol > 0 ? ((top3Vol / totalVol) * 100).toFixed(1) : '0.0';
  lines.push(
    `市場資金集中度：前三名（${records
      .slice(0, 3)
      .map((r) => r.name)
      .join('、')}）` +
      `成交量合計佔前二十名總量 ${concentration}%。` +
      (parseFloat(concentration) > 60
        ? '資金高度集中，市場主題明確。'
        : '資金分散，多元題材並行。')
  );

  // Notable price swing: find largest absolute change
  const withChange = records.filter((r) => r.change && parseFloat(r.change) > 0);
  if (withChange.length > 0) {
    const maxSwing = withChange.reduce((prev, cur) =>
      parseFloat(cur.change) > parseFloat(prev.change) ? cur : prev
    );
    lines.push(
      `漲跌幅最大個股：${maxSwing.name}（${maxSwing.code}），` +
        `漲跌差 ${maxSwing.dir}${maxSwing.change} 元，` +
        `收盤 ${maxSwing.closingPrice} 元，` +
        `最高 ${maxSwing.highestPrice} 元，最低 ${maxSwing.lowestPrice} 元。`
    );
  }

  // Second-place volume note
  if (records.length >= 2) {
    const r2 = records[1];
    const ratio =
      parseVol(top1.tradeVolume) > 0
        ? (parseVol(r2.tradeVolume) / parseVol(top1.tradeVolume)).toFixed(2)
        : '─';
    lines.push(
      `次席 ${r2.name}（${r2.code}）成交量為龍頭之 ${ratio} 倍，` +
        `收盤 ${r2.closingPrice} 元${r2.dir && r2.change ? `（${r2.dir}${r2.change}）` : ''}。`
    );
  }

  return lines;
}

function generateMultiComment(multiData: DayData[], period: PeriodType): string[] {
  const validDays = multiData.filter((d) => d.records && d.records.length > 0);
  if (!validDays.length) return [`本${periodLabel(period)}查無有效交易資料。`];

  const lines: string[] = [];

  // Average total volume per day
  const dailyTotals = validDays.map((d) =>
    d.records.reduce((s, r) => s + parseVol(r.tradeVolume), 0)
  );
  const avgTotal = dailyTotals.reduce((s, v) => s + v, 0) / dailyTotals.length;
  lines.push(
    `本${periodLabel(period)}共 ${validDays.length} 個交易日，` +
      `前二十名日均成交量約 ${formatVolume(String(Math.round(avgTotal)))} 股。`
  );

  // Most active stock across the period (by total volume)
  const volMap: Record<string, { name: string; total: number }> = {};
  validDays.forEach((d) => {
    d.records.forEach((r) => {
      if (!volMap[r.code]) volMap[r.code] = { name: r.name, total: 0 };
      volMap[r.code].total += parseVol(r.tradeVolume);
    });
  });
  const sorted = Object.values(volMap).sort((a, b) => b.total - a.total);
  if (sorted.length > 0) {
    lines.push(
      `本${periodLabel(period)}累計成交量最高個股為 ${sorted[0].name}，` +
        `合計成交 ${formatVolume(String(sorted[0].total))} 股，` +
        `顯示市場持續關注此標的。`
    );
  }

  // Highest & lowest volume days
  const maxIdx = dailyTotals.indexOf(Math.max(...dailyTotals));
  const minIdx = dailyTotals.indexOf(Math.min(...dailyTotals));
  lines.push(
    `量能最旺交易日：${validDays[maxIdx].date}，前二十名總量 ${formatVolume(String(dailyTotals[maxIdx]))} 股；` +
      `量能最低交易日：${validDays[minIdx].date}，僅 ${formatVolume(String(dailyTotals[minIdx]))} 股。`
  );

  // Conclusion
  const trend =
    dailyTotals[dailyTotals.length - 1] > dailyTotals[0]
      ? '量能呈擴大趨勢，市場動能逐步增強。'
      : dailyTotals[dailyTotals.length - 1] < dailyTotals[0]
      ? '量能呈萎縮趨勢，市場觀望情緒升溫。'
      : '量能維持穩定，市場動能無明顯變化。';
  lines.push(trend);

  return lines;
}

export default function AnalystComment({ data, multiData, period }: Props) {
  const isMulti = period !== 'day' && multiData.length > 0;
  const hasData = isMulti ? multiData.length > 0 : !!data;

  const commentLines = hasData
    ? isMulti
      ? generateMultiComment(multiData, period)
      : data
      ? generateDayComment(data)
      : []
    : [];

  return (
    <div
      className="rounded p-4"
      style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
    >
      {/* Header row */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold" style={{ color: 'var(--color-accent)' }}>
          ■ 分析師評語
        </span>
        <span
          className="text-xs px-2 py-0.5 rounded font-bold"
          style={{ background: 'var(--color-accent)', color: '#000' }}
        >
          BNF式評語
        </span>
        {(data || multiData.length > 0) && (
          <span className="text-xs ml-auto" style={{ color: 'var(--color-text-muted)' }}>
            {isMulti
              ? `${multiData.filter((d) => d.records?.length > 0).length} 個交易日`
              : data?.date}
          </span>
        )}
      </div>

      {/* Body */}
      {commentLines.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          請先查詢資料，系統將根據實際數據生成 BNF 風格之市場評語。
        </p>
      ) : (
        <div
          className="text-sm space-y-2 leading-relaxed"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {commentLines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}
    </div>
  );
}
