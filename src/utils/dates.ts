import type { BucketWidth } from '../types/anthropic.js';

export function selectBucketWidth(startStr: string, endStr: string): BucketWidth {
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffMs = end.getTime() - start.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffHours <= 24) return '1m';
  if (diffHours <= 7 * 24) return '1h';
  return '1d';
}

export function splitIntoWindows(startStr: string, endStr: string, maxDays: number): Array<{ start: string; end: string }> {
  const windows: Array<{ start: string; end: string }> = [];
  const start = new Date(startStr);
  const end = new Date(endStr);
  const windowMs = maxDays * 24 * 60 * 60 * 1000;

  let current = start;
  while (current < end) {
    const windowEnd = new Date(Math.min(current.getTime() + windowMs, end.getTime()));
    windows.push({
      start: current.toISOString(),
      end: windowEnd.toISOString(),
    });
    current = windowEnd;
  }

  return windows;
}

export function defaultDateRange(): { start: string; end: string } {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}
