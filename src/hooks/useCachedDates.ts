import { useState, useEffect } from 'react';
import { staticGetAllDates } from '../services/staticData';

/**
 * Fetches the set of YYYYMMDD dates that have data in db.json.
 * Used by DateSelector to grey out dates with no trading data.
 */
export function useCachedDates(): Set<string> {
  const [cachedDates, setCachedDates] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (import.meta.env.PROD) {
      staticGetAllDates()
        .then(dates => setCachedDates(new Set(dates)))
        .catch(() => {});
    } else {
      fetch('/api/stock/cached-dates')
        .then(r => r.json())
        .then(json => {
          if (json.success) setCachedDates(new Set(json.dates as string[]));
        })
        .catch(() => {/* ignore — calendar will just allow all dates */});
    }
  }, []);

  return cachedDates;
}
