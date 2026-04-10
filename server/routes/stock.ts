import { Router, Request, Response } from 'express';
import { getDayData, getMultipleDays, getCachedRange, getLastCachedDate, readCache } from '../services/twse.js';
import { getPrefetchStatus } from '../services/prefetch.js';

const router = Router();

// Prefetch progress
router.get('/prefetch/status', (_req: Request, res: Response) => {
  res.json({ success: true, data: getPrefetchStatus() });
});

// Sync status — returns last cached date so frontend knows how fresh the cache is
router.get('/sync/status', (_req: Request, res: Response) => {
  const lastDate = getLastCachedDate();
  const today = new Date();
  const todayStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
  res.json({
    success: true,
    data: {
      lastCachedDate: lastDate,
      today: todayStr,
      isUpToDate: lastDate !== null && lastDate >= todayStr,
    },
  });
});

// All cached YYYYMMDD dates — used by frontend to grey out non-data dates in calendar
router.get('/cached-dates', (_req: Request, res: Response) => {
  const cache = readCache();
  res.json({ success: true, dates: Object.keys(cache).sort() });
});

router.get('/today', async (_req: Request, res: Response) => {
  try {
    const apiRes = await fetch('https://openapi.twse.com.tw/v1/exchangeReport/MI_INDEX20');
    if (!apiRes.ok) {
      res.status(502).json({ success: false, error: 'Failed to fetch today\'s data' });
      return;
    }
    const data = await apiRes.json();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

router.get('/range/batch', async (req: Request, res: Response) => {
  try {
    const datesParam = req.query['dates'] as string | undefined;
    if (!datesParam) {
      res.status(400).json({ success: false, error: 'Missing dates query parameter' });
      return;
    }
    const dates = datesParam.split(',').map(d => d.trim()).filter(Boolean);
    const data = await getMultipleDays(dates);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

// Cache-only range query — instant, no TWSE calls
router.get('/range/cached', (req: Request, res: Response) => {
  try {
    const datesParam = req.query['dates'] as string | undefined;
    if (!datesParam) {
      res.status(400).json({ success: false, error: 'Missing dates query parameter' });
      return;
    }
    const dates = datesParam.split(',').map(d => d.trim()).filter(Boolean);
    const data = getCachedRange(dates);
    res.json({ success: true, data, cached: true });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

router.get('/:date', async (req: Request, res: Response) => {
  try {
    const { date } = req.params;
    const data = await getDayData(date);
    if (!data) {
      res.status(404).json({ success: false, error: '查無資料（可能為假日或非交易日）' });
      return;
    }
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

export default router;
