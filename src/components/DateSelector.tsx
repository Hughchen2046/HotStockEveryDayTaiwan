import { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import {
  toROCDateString,
  getWeekDates,
  getMonthDates,
  getQuarterDates,
  getYearDates,
  getAvailableYears,
  getISOWeekNum,
  getWeeksInYear,
  getLastDayOfMonth,
  getLastDayOfQuarter,
  getLastDayOfYear,
} from '../utils/dateUtils';
import type { PeriodType } from '../types/stock';
import { useCachedDates } from '../hooks/useCachedDates';

interface Props {
  period: PeriodType;
  selectedDate: string;
  onPeriodChange: (p: PeriodType) => void;
  onDateChange: (date: string) => void;
  /** Always called with the current (period, date) — no stale closure risk */
  onSearch: (period: PeriodType, date: string) => void;
  loading: boolean;
}

const PERIODS: { value: PeriodType; label: string }[] = [
  { value: 'day', label: '日' },
  { value: 'week', label: '週' },
  { value: 'month', label: '月' },
  { value: 'quarter', label: '季' },
  { value: 'year', label: '年' },
];

const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
const QUARTER_LABELS = ['第一季', '第二季', '第三季', '第四季'];

function yyyymmddToDate(s: string): Date | null {
  if (!s || s.length !== 8) return null;
  return new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`);
}

function dateToYYYYMMDD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function getRangeLabel(period: PeriodType, selectedDate: string): string {
  if (!selectedDate || selectedDate.length !== 8) return '';
  if (period === 'day') return toROCDateString(selectedDate);
  let dates: string[] = [];
  if (period === 'week') dates = getWeekDates(selectedDate);
  else if (period === 'month') dates = getMonthDates(selectedDate);
  else if (period === 'quarter') dates = getQuarterDates(selectedDate);
  else if (period === 'year') dates = getYearDates(selectedDate);
  if (dates.length === 0) return '';
  const start = toROCDateString(dates[0]);
  const end = toROCDateString(dates[dates.length - 1]);
  return `${start} ～ ${end}（共 ${dates.length} 個交易日）`;
}

const selectStyle: React.CSSProperties = {
  background: 'var(--color-bg-secondary)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text-primary)',
  colorScheme: 'dark',
};

/** Computes the derived end-of-period date from the selector state, bypassing App.tsx closure */
function computeDate(
  p: PeriodType,
  selYear: number, selMonth: number, selQuarter: number,
  weeks: ReturnType<typeof getWeeksInYear>, selWeek: number,
  dayDate: string
): string {
  if (p === 'day') return dayDate;
  if (p === 'week') {
    const entry = weeks.find(w => w.weekNum === selWeek) ?? weeks[weeks.length - 1];
    return entry?.endDate ?? dayDate;
  }
  if (p === 'month') return getLastDayOfMonth(selYear, selMonth);
  if (p === 'quarter') return getLastDayOfQuarter(selYear, selQuarter);
  if (p === 'year') return getLastDayOfYear(selYear);
  return dayDate;
}

export default function DateSelector({
  period,
  selectedDate,
  onPeriodChange,
  onDateChange,
  onSearch,
  loading,
}: Props) {
  const now = new Date();
  const [selYear, setSelYear] = useState<number>(now.getFullYear());
  const [selMonth, setSelMonth] = useState<number>(now.getMonth() + 1);
  const [selQuarter, setSelQuarter] = useState<number>(Math.ceil((now.getMonth() + 1) / 3));
  const [selWeek, setSelWeek] = useState<number>(getISOWeekNum(now));

  const years = getAvailableYears();
  const weeks = getWeeksInYear(selYear);
  const cachedDates = useCachedDates(); // Set<YYYYMMDD> of dates that have data

  // Clamp week selection when year changes
  useEffect(() => {
    if (weeks.length > 0 && selWeek > weeks[weeks.length - 1].weekNum) {
      setSelWeek(weeks[weeks.length - 1].weekNum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selYear]);

  // Sync derived date to parent for display purposes only — never triggers search
  useEffect(() => {
    if (period === 'day') return; // day mode is controlled directly by DatePicker
    const derived = computeDate(period, selYear, selMonth, selQuarter, weeks, selWeek, selectedDate);
    if (derived && derived !== selectedDate) onDateChange(derived);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, selYear, selMonth, selQuarter, selWeek]);

  /** Call this whenever user wants to trigger a search — always uses fresh local state */
  function triggerSearch(overridePeriod?: PeriodType) {
    const p = overridePeriod ?? period;
    const d = computeDate(p, selYear, selMonth, selQuarter, weeks, selWeek, selectedDate);
    onDateChange(d);
    onSearch(p, d);
  }

  const rangeLabel = getRangeLabel(period, computeDate(period, selYear, selMonth, selQuarter, weeks, selWeek, selectedDate));

  return (
    <div
      className="rounded p-4 flex flex-wrap items-center gap-3"
      style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
    >
      {/* Period toggles */}
      <div className="flex gap-1">
        {PERIODS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => onPeriodChange(value)}
            className="px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer"
            style={
              period === value
                ? { background: 'var(--color-accent)', color: '#000', fontWeight: 700, border: '1px solid var(--color-accent)' }
                : { background: 'transparent', color: 'var(--color-text-secondary)', border: '1px solid var(--color-border)' }
            }
            onMouseEnter={(e) => {
              if (period !== value) (e.currentTarget as HTMLButtonElement).style.background = 'var(--color-bg-secondary)';
            }}
            onMouseLeave={(e) => {
              if (period !== value) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Divider */}
      <div className="h-6 w-px hidden sm:block" style={{ background: 'var(--color-border)' }} />

      {/* Period-specific pickers */}
      <div className="flex items-center gap-2">
        {period === 'day' && (
          <DatePicker
            selected={yyyymmddToDate(selectedDate)}
            onChange={(date: Date | null) => {
              if (date) onDateChange(dateToYYYYMMDD(date));
            }}
            maxDate={new Date()}
            filterDate={(date: Date) => {
              // If we have cached date info, only allow dates that have trading data
              if (cachedDates.size === 0) return true; // loading — allow all
              return cachedDates.has(dateToYYYYMMDD(date));
            }}
            dateFormat="yyyy-MM-dd"
            placeholderText="選擇日期"
          />
        )}

        {period === 'week' && (
          <>
            <select
              value={selYear}
              onChange={(e) => setSelYear(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select
              value={selWeek}
              onChange={(e) => setSelWeek(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {weeks.map(w => (
                <option key={w.weekNum} value={w.weekNum}>{w.label}</option>
              ))}
            </select>
          </>
        )}

        {period === 'month' && (
          <>
            <select
              value={selYear}
              onChange={(e) => setSelYear(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select
              value={selMonth}
              onChange={(e) => setSelMonth(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {MONTH_LABELS.map((lbl, i) => (
                <option key={i + 1} value={i + 1}>{lbl}</option>
              ))}
            </select>
          </>
        )}

        {period === 'quarter' && (
          <>
            <select
              value={selYear}
              onChange={(e) => setSelYear(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select
              value={selQuarter}
              onChange={(e) => setSelQuarter(parseInt(e.target.value))}
              className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
              style={selectStyle}
            >
              {QUARTER_LABELS.map((lbl, i) => (
                <option key={i + 1} value={i + 1}>{lbl}</option>
              ))}
            </select>
          </>
        )}

        {period === 'year' && (
          <select
            value={selYear}
            onChange={(e) => setSelYear(parseInt(e.target.value))}
            className="rounded px-2 py-1.5 text-sm outline-none cursor-pointer"
            style={selectStyle}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
      </div>

      {/* Search button */}
      <button
        onClick={() => triggerSearch()}
        disabled={loading}
        className="rounded px-4 py-1.5 text-sm font-bold transition-opacity cursor-pointer disabled:opacity-50"
        style={{ background: 'var(--color-accent)', color: '#000', border: 'none' }}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" style={{ color: '#000' }}>
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
            </svg>
            資料載入中...
          </span>
        ) : (
          '查詢分析'
        )}
      </button>

      {/* Range label */}
      {rangeLabel && (
        <span className="text-xs w-full mt-1" style={{ color: 'var(--color-text-muted)' }}>
          ▶ 查詢範圍：{rangeLabel}
        </span>
      )}
    </div>
  );
}

