import { TtlCache } from './ttl-cache';

describe('TtlCache', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('validates constructor options', () => {
    expect(() => new TtlCache({ ttlMs: 0 })).toThrow();
    expect(() => new TtlCache({ ttlMs: -100 })).toThrow();
    expect(() => new TtlCache({ ttlMs: Number.NaN })).toThrow();
    expect(() => new TtlCache({ ttlMs: 1000, maxEntries: 0 })).toThrow();
    expect(() => new TtlCache({ ttlMs: 1000, maxEntries: 1.5 })).toThrow();
  });

  it('stores and retrieves values within TTL and expires at exact boundary (expiresAt === Date.now())', () => {
    let now = 1_700_000_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const cache = new TtlCache<string, number>({ ttlMs: 1000, maxEntries: 2 });

    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);

    now += 999;
    expect(cache.get('a')).toBe(1);

    now += 1; // exact boundary: expiresAt === Date.now()
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('evicts oldest entry when exceeding maxEntries', () => {
    const cache = new TtlCache<string, string>({ ttlMs: 10_000, maxEntries: 2 });
    cache.set('first', '1');
    cache.set('second', '2');
    cache.set('third', '3');

    expect(cache.size).toBe(2);
    expect(cache.get('first')).toBeUndefined();
    expect(cache.get('second')).toBe('2');
    expect(cache.get('third')).toBe('3');
  });

  it('caches getOrCompute result, coalesces concurrent callers, and refetches after TTL', async () => {
    let now = 1_700_000_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const cache = new TtlCache<string, string>({ ttlMs: 5000 });
    let count = 0;

    const loader = jest.fn(async () => {
      count += 1;
      await Promise.resolve();
      return `v${count}`;
    });

    const [a, b] = await Promise.all([
      cache.getOrCompute('k', loader),
      cache.getOrCompute('k', loader),
    ]);
    expect(a).toBe('v1');
    expect(b).toBe('v1');
    expect(loader).toHaveBeenCalledTimes(1);

    now += 4999;
    expect(await cache.getOrCompute('k', loader)).toBe('v1');
    expect(loader).toHaveBeenCalledTimes(1);

    now += 1; // exact expiry
    expect(await cache.getOrCompute('k', loader)).toBe('v2');
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('prevents stale write-back when invalidate() is called while loader is in flight', async () => {
    const cache = new TtlCache<string, string>({ ttlMs: 10_000 });
    let resolveDeferred!: (val: string) => void;
    const deferred = new Promise<string>((resolve) => {
      resolveDeferred = resolve;
    });

    const pending = cache.getOrCompute('k', () => deferred);
    cache.invalidate('k');

    resolveDeferred('stale-value');
    expect(await pending).toBe('stale-value');
    // Stale result must NOT have been written back to the cache
    expect(cache.get('k')).toBeUndefined();

    const fresh = await cache.getOrCompute('k', async () => 'fresh-value');
    expect(fresh).toBe('fresh-value');
    expect(cache.get('k')).toBe('fresh-value');
  });

  it('does not cache rejected promises and allows clean retry', async () => {
    const cache = new TtlCache<string, string>({ ttlMs: 10_000 });
    const failing = jest.fn().mockRejectedValueOnce(new Error('boom'));
    await expect(cache.getOrCompute('k', failing)).rejects.toThrow('boom');
    expect(cache.get('k')).toBeUndefined();

    const recovered = await cache.getOrCompute('k', async () => 'ok');
    expect(recovered).toBe('ok');
  });
});
