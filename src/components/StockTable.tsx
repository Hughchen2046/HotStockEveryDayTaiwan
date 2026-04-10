import { formatVolume } from '../utils/dateUtils';
import type { DayData } from '../types/stock';

interface Props {
  data: DayData | null;
  loading: boolean;
  error: string | null;
  fromCache?: boolean;
}

const COLUMNS = [
  '排名',
  '證券代號',
  '證券名稱',
  '成交股數',
  '成交筆數',
  '開盤價',
  '最高價',
  '最低價',
  '收盤價',
  '漲跌',
  '漲跌價差',
  '最後揭示買價',
  '最後揭示賣價',
];

const RANK_STYLES: Record<number, { color: string; label: string }> = {
  1: { color: '#f59e0b', label: '🥇' },
  2: { color: '#9ca3af', label: '🥈' },
  3: { color: '#b45309', label: '🥉' },
};

function DirBadge({ dir }: { dir: string }) {
  const isUp = dir.includes('+') || dir.includes('▲');
  const isDown = dir.includes('-') || dir.includes('▽');
  const color = isUp
    ? 'var(--color-green)'
    : isDown
    ? 'var(--color-red)'
    : 'var(--color-text-muted)';
  return (
    <span className="font-bold" style={{ color }}>
      {dir || '─'}
    </span>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 20 }).map((_, i) => (
        <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
          {COLUMNS.map((_, j) => (
            <td key={j} className="px-3 py-2.5">
              <div
                className="rounded animate-pulse h-3"
                style={{
                  background: 'var(--color-border)',
                  width: j === 2 ? '80px' : j === 0 ? '24px' : '56px',
                }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export default function StockTable({ data, loading, error, fromCache }: Props) {
  return (
    <div
      className="rounded flex flex-col"
      style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        minHeight: '300px',
      }}
    >
      {/* Table title */}
      <div
        className="px-4 py-3 flex-shrink-0 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <span
          className="text-sm font-bold"
          style={{ color: 'var(--color-accent)' }}
        >
          {data?.title ?? '■ 成交量前二十名證券'}
        </span>
        {fromCache && (
          <span
            className="text-xs px-2 py-0.5 rounded"
            style={{ background: 'var(--color-accent-dim)', color: 'var(--color-accent)', border: '1px solid var(--color-accent)' }}
          >
            ⚡ 快取
          </span>
        )}
      </div>

      {/* Scrollable table area */}
      <div className="overflow-auto flex-1">
        {error ? (
          <div className="flex items-center justify-center h-32">
            <span className="text-sm" style={{ color: 'var(--color-red)' }}>
              ⚠ {error}
            </span>
          </div>
        ) : !loading && !data ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <span className="text-2xl">📊</span>
            <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              請選擇日期後按「查詢分析」
            </span>
          </div>
        ) : !loading && data && data.records.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              查無資料（可能為假日或非交易日）
            </span>
          </div>
        ) : (
          <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
            <thead
              className="sticky top-0"
              style={{ background: 'var(--color-bg-header)' }}
            >
              <tr>
                {COLUMNS.map((col) => (
                  <th
                    key={col}
                    className="px-3 py-2 text-left font-semibold uppercase tracking-wide whitespace-nowrap"
                    style={{ color: 'var(--color-accent)', fontSize: '11px' }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : (
                data?.records.map((r, idx) => {
                  const rankStyle = RANK_STYLES[r.rank];
                  const rowBg =
                    idx % 2 === 0
                      ? 'var(--color-bg-card)'
                      : 'var(--color-bg-secondary)';
                  const isUp = r.dir.includes('+') || r.dir.includes('▲');
                  const isDown = r.dir.includes('-') || r.dir.includes('▽');
                  const changeColor = isUp
                    ? 'var(--color-green)'
                    : isDown
                    ? 'var(--color-red)'
                    : 'var(--color-text-muted)';

                  return (
                    <tr
                      key={r.rank}
                      style={{
                        background: rowBg,
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      {/* 排名 */}
                      <td className="px-3 py-2.5 font-bold whitespace-nowrap">
                        {rankStyle ? (
                          <span style={{ color: rankStyle.color }}>
                            {rankStyle.label} {r.rank}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--color-accent)' }}>{r.rank}</span>
                        )}
                      </td>
                      {/* 證券代號 */}
                      <td
                        className="px-3 py-2.5 whitespace-nowrap"
                        style={{ color: 'var(--color-blue)' }}
                      >
                        {r.code}
                      </td>
                      {/* 證券名稱 */}
                      <td
                        className="px-3 py-2.5 whitespace-nowrap font-medium"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {r.name}
                      </td>
                      {/* 成交股數 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {formatVolume(r.tradeVolume)}
                      </td>
                      {/* 成交筆數 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {r.transaction}
                      </td>
                      {/* 開盤價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {r.openingPrice}
                      </td>
                      {/* 最高價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-green)' }}
                      >
                        {r.highestPrice}
                      </td>
                      {/* 最低價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-red)' }}
                      >
                        {r.lowestPrice}
                      </td>
                      {/* 收盤價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-bold"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {r.closingPrice}
                      </td>
                      {/* 漲跌 */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <DirBadge dir={r.dir} />
                      </td>
                      {/* 漲跌價差 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-medium"
                        style={{ color: changeColor }}
                      >
                        {r.change}
                      </td>
                      {/* 最後揭示買價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {r.lastBestBidPrice}
                      </td>
                      {/* 最後揭示賣價 */}
                      <td
                        className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {r.lastBestAskPrice}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
