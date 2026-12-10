/** Fixed-window per-client rate limiter (in-memory, per instance). */
const windows = new Map<string, { start: number; count: number }>();

export function rateLimit(clientKey: string, limit = 60, windowMs = 60_000): { ok: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  const w = windows.get(clientKey);
  if (!w || now - w.start >= windowMs) {
    windows.set(clientKey, { start: now, count: 1 });
    if (windows.size > 5000) {
      for (const [k, v] of windows) if (now - v.start >= windowMs) windows.delete(k);
    }
    return { ok: true, remaining: limit - 1, resetMs: windowMs };
  }
  w.count++;
  return { ok: w.count <= limit, remaining: Math.max(0, limit - w.count), resetMs: windowMs - (now - w.start) };
}

export function clientKeyFrom(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || headers.get("x-real-ip") || "anonymous";
}
