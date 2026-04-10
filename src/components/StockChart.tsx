import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { toROCDateString, periodLabel } from '../utils/dateUtils';
import type { DayData, PeriodType } from '../types/stock';

interface Props {
  multiData: DayData[];
  period: PeriodType;
  loading: boolean;
  dayData?: DayData | null;
}

const MULTI_COLORS = ['#f59e0b', '#3b82f6', '#22c55e', '#ef4444', '#a855f7'];

function parseVol(vol: string): number {
  const n = parseInt(vol.replace(/,/g, ''), 10);
  return isNaN(n) ? 0 : n;
}

function fmtYAxis(value: number): string {
  if (value >= 100_000_000) return (value / 100_000_000).toFixed(1) + '億';
  if (value >= 10_000) return (value / 10_000).toFixed(0) + '萬';
  return String(value);
}

// Custom dark tooltip
function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded p-3 text-xs"
      style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text-primary)',
        minWidth: '140px',
      }}
    >
      <p className="font-bold mb-1" style={{ color: 'var(--color-accent)' }}>
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: {fmtYAxis(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function StockChart({ multiData, period, loading, dayData }: Props) {
  const title = `■ 成交量趨勢分析（${periodLabel(period)}）`;

  // ── Day mode: top 20 stocks by volume ──────────────────────────────────────
  if (period === 'day') {
    const records = dayData?.records ?? [];
    const chartData = records.map((r) => ({
      name: r.name.length > 5 ? r.name.slice(0, 5) + '…' : r.name,
      fullName: r.name,
      code: r.code,
      volume: parseVol(r.tradeVolume),
    }));

    return (
      <div
        className="rounded p-4 flex flex-col gap-3"
        style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
      >
        <span className="text-sm font-bold" style={{ color: 'var(--color-accent)' }}>
          {title}
        </span>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <span className="text-sm animate-pulse" style={{ color: 'var(--color-text-muted)' }}>
              載入中…
            </span>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              請選擇日期範圍進行查詢
            </span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 60 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--color-text-secondary)', fontSize: 10 }}
                angle={-40}
                textAnchor="end"
                interval={0}
                height={60}
              />
              <YAxis
                tickFormatter={fmtYAxis}
                tick={{ fill: 'var(--color-text-secondary)', fontSize: 10 }}
                width={60}
              />
              <Tooltip
                content={
                  <CustomTooltip />
                }
              />
              <Bar
                dataKey="volume"
                name="成交股數"
                fill="var(--color-accent)"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    );
  }

  // ── Multi-day mode: top 5 stocks across dates ───────────────────────────────
  // Identify top 5 stocks from the most recent day with data
  const latestDay = [...multiData]
    .reverse()
    .find((d) => d.records && d.records.length > 0);
  const top5 = latestDay?.records.slice(0, 5) ?? [];

  const chartData = multiData
    .filter((d) => d.records && d.records.length > 0)
    .map((d) => {
      const point: Record<string, string | number> = {
        date: toROCDateString(d.date),
      };
      top5.forEach((s) => {
        const found = d.records.find((r) => r.code === s.code);
        point[s.name] = found ? parseVol(found.tradeVolume) : 0;
      });
      return point;
    });

  return (
    <div
      className="rounded p-4 flex flex-col gap-3"
      style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
    >
      <span className="text-sm font-bold" style={{ color: 'var(--color-accent)' }}>
        {title}
      </span>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <span className="text-sm animate-pulse" style={{ color: 'var(--color-text-muted)' }}>
            載入中…
          </span>
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            請選擇日期範圍進行查詢
          </span>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 40 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border)"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--color-text-secondary)', fontSize: 9 }}
              angle={-30}
              textAnchor="end"
              interval={Math.max(0, Math.floor(chartData.length / 10) - 1)}
              height={50}
            />
            <YAxis
              tickFormatter={fmtYAxis}
              tick={{ fill: 'var(--color-text-secondary)', fontSize: 10 }}
              width={60}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ color: 'var(--color-text-secondary)', fontSize: '11px' }}
            />
            {top5.map((s, i) => (
              <Bar
                key={s.code}
                dataKey={s.name}
                stackId="a"
                fill={MULTI_COLORS[i % MULTI_COLORS.length]}
                radius={i === top5.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
