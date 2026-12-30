export interface TtlCacheOptions {
  ttlMs: number;
  maxEntries?: number;
}

interface CacheEntry<V> {
  expiresAt: number;
  value: V;
}

export class TtlCache<K, V> {
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly entries = new Map<K, CacheEntry<V>>();
  private readonly inFlight = new Map<K, Promise<V>>();
  private generation = 0;

  constructor(options: TtlCacheOptions) {
    if (!Number.isFinite(options.ttlMs) || options.ttlMs <= 0) {
      throw new Error('TtlCache ttlMs must be a positive finite number');
    }
    const maxEntries = options.maxEntries ?? 100;
    if (!Number.isInteger(maxEntries) || maxEntries < 1) {
      throw new Error('TtlCache maxEntries must be an integer >= 1');
    }
    this.ttlMs = options.ttlMs;
    this.maxEntries = maxEntries;
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: K): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: K, value: V): void {
    if (!this.entries.has(key) && this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey !== undefined) {
        this.entries.delete(oldestKey);
      }
    }
    this.entries.set(key, {
      expiresAt: Date.now() + this.ttlMs,
      value,
    });
  }

  async getOrCompute(key: K, loader: () => Promise<V>): Promise<V> {
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
    if (cached) {
      this.entries.delete(key);
    }

    const existingFlight = this.inFlight.get(key);
    if (existingFlight) {
      return existingFlight;
    }

    const gen = this.generation;
    const promise = loader()
      .then((value) => {
        if (gen === this.generation) {
          this.set(key, value);
        }
        return value;
      })
      .finally(() => {
        if (this.inFlight.get(key) === promise) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  invalidate(key?: K): void {
    this.generation += 1;
    if (key !== undefined) {
      this.entries.delete(key);
      this.inFlight.delete(key);
    } else {
      this.entries.clear();
      this.inFlight.clear();
    }
  }
}
