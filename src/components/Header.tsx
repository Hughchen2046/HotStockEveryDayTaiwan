import { useEffect, useState } from 'react';

interface PrefetchStatus {
  running: boolean;
  total: number;
  done: number;
  skipped: number;
}

function usePrefetchStatus() {
  const [status, setStatus] = useState<PrefetchStatus | null>(null);

  useEffect(() => {
    if (import.meta.env.PROD) return; // No backend in production
    const poll = async () => {
      try {
        const res = await fetch('/api/stock/prefetch/status');
        const json = await res.json();
        if (json.success) setStatus(json.data);
      } catch { /* ignore */ }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, []);

  return status;
}

export default function Header() {
  const [time, setTime] = useState(() => new Date());
  const prefetch = usePrefetchStatus();

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = `${pad(time.getHours())}:${pad(time.getMinutes())}:${pad(time.getSeconds())}`;
  const dateStr = `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;

  const prefetchPct = prefetch && prefetch.total > 0
    ? Math.round((prefetch.done / prefetch.total) * 100)
    : null;

  return (
    <header
      style={{
        background: 'var(--color-bg-header)',
        borderBottom: '1px solid var(--color-border)',
      }}
      className="flex items-center justify-between px-6 flex-shrink-0 flex-wrap gap-2 py-3"
    >
      <div className="flex flex-col">
        <span
          className="font-bold text-base tracking-widest"
          style={{ color: 'var(--color-accent)', fontFamily: "'Courier New', monospace" }}
        >
          ■ TWSE MARKET ANALYSIS
        </span>
        <span
          className="text-xs mt-0.5"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          成交量前二十名證券分析系統
        </span>
      </div>

      {/* Prefetch progress */}
      {prefetch && prefetch.running && prefetchPct !== null && (
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
          <span className="animate-pulse">⬇</span>
          <span>歷史資料預取中</span>
          <div
            className="rounded-full overflow-hidden"
            style={{ width: '80px', height: '4px', background: 'var(--color-border)' }}
          >
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${prefetchPct}%`, background: 'var(--color-accent)' }}
            />
          </div>
          <span style={{ color: 'var(--color-accent)' }}>{prefetchPct}%</span>
          <span>({prefetch.done}/{prefetch.total})</span>
        </div>
      )}
      {prefetch && !prefetch.running && prefetch.done > 0 && (
        <div className="text-xs" style={{ color: 'var(--color-green)' }}>
          ✓ 歷史資料已快取 {prefetch.done + prefetch.skipped} 天
        </div>
      )}

      <div className="flex items-center gap-4">
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {dateStr}
        </span>
        <span
          className="font-bold text-lg tabular-nums tracking-widest"
          style={{ color: 'var(--color-accent)' }}
        >
          {timeStr}
        </span>
      </div>
    </header>
  );
}
