import { useState, useCallback, useRef } from 'react';
import type { DayData, PeriodType } from '../types/stock';
import { getWeekDates, getMonthDates, getQuarterDates, getYearDates } from '../utils/dateUtils';
import { staticGetDayData, staticGetRange } from '../services/staticData';

export function useStockData() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dayData, setDayData] = useState<DayData | null>(null);
  const [multiData, setMultiData] = useState<DayData[]>([]);
  const [fromCache, setFromCache] = useState(false);

  const fetchIdRef = useRef(0);

  const fetchData = useCallback(async (period: PeriodType, selectedDate: string) => {
    const myId = ++fetchIdRef.current;
    setLoading(true);
    setError(null);
    try {
      if (import.meta.env.PROD) {
        // ── Static mode: read from public/db.json ──
        if (period === 'day') {
          const data = await staticGetDayData(selectedDate);
          if (myId !== fetchIdRef.current) return;
          if (!data) throw new Error('查無資料（可能為假日或非交易日）');
          setDayData(data);
          setMultiData([]);
          setFromCache(true);
        } else {
          let dates: string[] = [];
          if (period === 'week') dates = getWeekDates(selectedDate);
          else if (period === 'month') dates = getMonthDates(selectedDate);
          else if (period === 'quarter') dates = getQuarterDates(selectedDate);
          else if (period === 'year') dates = getYearDates(selectedDate);

          const results = await staticGetRange(dates);
          if (myId !== fetchIdRef.current) return;
          setMultiData(results);
          if (results.length > 0) setDayData(results[results.length - 1]);
          else throw new Error('查無資料（此期間無交易資料）');
          setFromCache(true);
        }
      } else {
        // ── Dev mode: use Express API ──
        if (period === 'day') {
          const res = await fetch('/api/stock/' + selectedDate);
          const json = await res.json();
          if (myId !== fetchIdRef.current) return;
          if (!json.success) throw new Error(json.error || '查無資料');
          setDayData(json.data);
          setMultiData([]);
          setFromCache(false);
        } else {
          let dates: string[] = [];
          if (period === 'week') dates = getWeekDates(selectedDate);
          else if (period === 'month') dates = getMonthDates(selectedDate);
          else if (period === 'quarter') dates = getQuarterDates(selectedDate);
          else if (period === 'year') dates = getYearDates(selectedDate);

          const cacheRes = await fetch('/api/stock/range/cached?dates=' + dates.join(','));
          const cacheJson = await cacheRes.json();
          if (myId !== fetchIdRef.current) return;
          const cachedResults: DayData[] = cacheJson.data ?? [];

          if (cachedResults.length > 0) {
            setMultiData(cachedResults);
            setDayData(cachedResults[cachedResults.length - 1]);
            setFromCache(true);

            const cachedDates = new Set(cachedResults.map((d: DayData) => d.date));
            const missingDates = dates.filter(d => !cachedDates.has(d));
            if (missingDates.length > 0) {
              fetch('/api/stock/range/batch?dates=' + missingDates.join(','))
                .catch(() => {});
            }
            return;
          }

          const res = await fetch('/api/stock/range/batch?dates=' + dates.join(','));
          const json = await res.json();
          if (myId !== fetchIdRef.current) return;
          if (!json.success) throw new Error(json.error || '查無資料');
          const results: DayData[] = (json.data as (DayData | null)[]).filter(
            (d): d is DayData => d !== null
          );
          setMultiData(results);
          if (results.length > 0) setDayData(results[results.length - 1]);
          else setDayData(null);
          setFromCache(false);
        }
      }
    } catch (err) {
      if (myId !== fetchIdRef.current) return;
      setError(err instanceof Error ? err.message : '發生錯誤');
    } finally {
      if (myId === fetchIdRef.current) setLoading(false);
    }
  }, []);

  return { loading, error, dayData, multiData, fetchData, fromCache };
}

