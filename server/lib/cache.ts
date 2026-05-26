export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class SimpleCache {
  private cache: Record<string, CacheEntry<any>> = {};

  get<T>(key: string, ttlMs: number): T | null {
    const entry = this.cache[key];
    if (!entry) return null;
    const age = Date.now() - entry.timestamp;
    if (age > ttlMs) {
      delete this.cache[key];
      return null;
    }
    return entry.data;
  }

  set<T>(key: string, data: T): void {
    this.cache[key] = {
      data,
      timestamp: Date.now(),
    };
  }

  invalidate(key: string): void {
    delete this.cache[key];
  }
}

export const apiCache = new SimpleCache();
