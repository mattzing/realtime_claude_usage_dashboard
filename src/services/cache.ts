interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data as T;
}

export function cacheSet<T>(key: string, data: T, ttlMs: number): void {
  store.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export function cacheTtlForRange(start: string, end: string): number {
  const endDate = new Date(end);
  const now = new Date();
  // If the range includes today, use a short TTL (60s)
  // Otherwise cache for 1 hour since historical data doesn't change
  if (endDate.toDateString() === now.toDateString() || endDate > now) {
    return 60_000;
  }
  return 3_600_000;
}
