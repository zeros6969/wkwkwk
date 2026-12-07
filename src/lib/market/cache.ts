/**
 * Minimal in-memory TTL cache with stale fallback and request coalescing.
 * Per server instance (serverless instances each hold their own copy). For a
 * multi-instance deployment swap this for a shared store (e.g. Redis) behind
 * the same interface.
 */
interface Entry<T> {
  value: T;
  fetchedAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_ENTRIES = 200;

export interface CachedResult<T> {
  value: T;
  fetchedAt: number;
  cached: boolean;
  stale: boolean;
  error?: string;
}

export async function cached<T>(key: string, ttlMs: number, maxStaleMs: number, loader: () => Promise<T>): Promise<CachedResult<T>> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && now - hit.fetchedAt < ttlMs) return { value: hit.value, fetchedAt: hit.fetchedAt, cached: true, stale: false };
  try {
    let p = inflight.get(key) as Promise<T> | undefined;
    if (!p) {
      p = loader();
      inflight.set(key, p);
    }
    const value = await p;
    if (store.size >= MAX_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
    store.set(key, { value, fetchedAt: Date.now() });
    return { value, fetchedAt: Date.now(), cached: false, stale: false };
  } catch (e) {
    // Serve the last good value, explicitly flagged stale, if it is not too old.
    if (hit && now - hit.fetchedAt < maxStaleMs) {
      return { value: hit.value, fetchedAt: hit.fetchedAt, cached: true, stale: true, error: e instanceof Error ? e.message : "Upstream error" };
    }
    throw e;
  } finally {
    inflight.delete(key);
  }
}
