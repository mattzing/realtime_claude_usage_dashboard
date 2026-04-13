import { Router, type Request, type Response } from 'express';
import { getUsageReport, getCostReport, healthCheck } from '../services/anthropic.js';
import { cacheGet, cacheSet, cacheTtlForRange } from '../services/cache.js';
import { selectBucketWidth, splitIntoWindows, defaultDateRange } from '../utils/dates.js';
import {
  transformUsageTimeseries,
  transformCostTimeseries,
  transformUsageByModel,
  transformSummary,
} from '../utils/transform.js';
import type { UsageBucket } from '../types/anthropic.js';

export const apiRouter = Router();

function parseDateParams(req: Request): { start: string; end: string } {
  const defaults = defaultDateRange();
  const start = (req.query.start as string) || defaults.start;
  const end = (req.query.end as string) || defaults.end;
  return { start, end };
}

apiRouter.get('/usage/timeseries', async (req: Request, res: Response) => {
  try {
    const { start, end } = parseDateParams(req);
    const cacheKey = `usage:ts:${start}:${end}`;
    const cached = cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const bucketWidth = selectBucketWidth(start, end);
    let buckets: UsageBucket[];

    if (bucketWidth === '1d') {
      const windows = splitIntoWindows(start, end, 31);
      buckets = [];
      for (const w of windows) {
        const data = await getUsageReport({
          starting_at: w.start,
          ending_at: w.end,
          bucket_width: '1d',
        });
        buckets.push(...data);
      }
    } else {
      buckets = await getUsageReport({
        starting_at: start,
        ending_at: end,
        bucket_width: bucketWidth,
      });
    }

    const result = transformUsageTimeseries(buckets);
    cacheSet(cacheKey, result, cacheTtlForRange(start, end));
    res.json(result);
  } catch (err) {
    console.error('Usage timeseries error:', err);
    res.status(500).json({ error: String(err) });
  }
});

apiRouter.get('/usage/by-model', async (req: Request, res: Response) => {
  try {
    const { start, end } = parseDateParams(req);
    const cacheKey = `usage:model:${start}:${end}`;
    const cached = cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const windows = splitIntoWindows(start, end, 31);
    const buckets: UsageBucket[] = [];
    for (const w of windows) {
      const data = await getUsageReport({
        starting_at: w.start,
        ending_at: w.end,
        bucket_width: '1d',
        group_by: 'model',
      });
      buckets.push(...data);
    }

    const result = transformUsageByModel(buckets);
    cacheSet(cacheKey, result, cacheTtlForRange(start, end));
    res.json(result);
  } catch (err) {
    console.error('Usage by model error:', err);
    res.status(500).json({ error: String(err) });
  }
});

apiRouter.get('/cost/timeseries', async (req: Request, res: Response) => {
  try {
    const { start, end } = parseDateParams(req);
    const cacheKey = `cost:ts:${start}:${end}`;
    const cached = cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const windows = splitIntoWindows(start, end, 31);
    const allBuckets = [];
    for (const w of windows) {
      const data = await getCostReport({
        starting_at: w.start,
        ending_at: w.end,
        bucket_width: '1d',
      });
      allBuckets.push(...data);
    }

    const result = transformCostTimeseries(allBuckets);
    cacheSet(cacheKey, result, cacheTtlForRange(start, end));
    res.json(result);
  } catch (err) {
    console.error('Cost timeseries error:', err);
    res.status(500).json({ error: String(err) });
  }
});

apiRouter.get('/summary', async (req: Request, res: Response) => {
  try {
    const { start, end } = parseDateParams(req);
    const cacheKey = `summary:${start}:${end}`;
    const cached = cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const windows = splitIntoWindows(start, end, 31);
    const usageBuckets: UsageBucket[] = [];
    const costBuckets = [];

    for (const w of windows) {
      const [usage, cost] = await Promise.all([
        getUsageReport({ starting_at: w.start, ending_at: w.end, bucket_width: '1d' }),
        getCostReport({ starting_at: w.start, ending_at: w.end, bucket_width: '1d' }),
      ]);
      usageBuckets.push(...usage);
      costBuckets.push(...cost);
    }

    const result = transformSummary(usageBuckets, costBuckets, start, end);
    cacheSet(cacheKey, result, cacheTtlForRange(start, end));
    res.json(result);
  } catch (err) {
    console.error('Summary error:', err);
    res.status(500).json({ error: String(err) });
  }
});

apiRouter.get('/health', async (_req: Request, res: Response) => {
  const result = await healthCheck();
  res.status(result.ok ? 200 : 503).json(result);
});

apiRouter.get('/config', (_req: Request, res: Response) => {
  res.json({ refreshInterval: parseInt(process.env.REFRESH_INTERVAL_SECONDS || '60', 10) });
});
