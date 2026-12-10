import { project, type Series } from "@/lib/engines/projection";
import { cached } from "@/lib/market/cache";
import { fetchDailyCandles, fetchPerpContexts, HL_SOURCE } from "@/lib/market/hyperliquid";
import { envelope, failure, limited, MAX_STALE_MS } from "@/lib/market/respond";

export const dynamic = "force-dynamic";

const PROJECTION_TTL_MS = 10 * 60_000;

/** Map of the most traded perps by co-movement of daily returns. */
export async function GET(req: Request) {
  const blocked = limited(req);
  if (blocked) return blocked;
  const url = new URL(req.url);
  const n = Math.min(30, Math.max(5, Number(url.searchParams.get("n")) || 20));
  const days = Math.min(180, Math.max(30, Number(url.searchParams.get("days")) || 90));
  try {
    const r = await cached(`atlas:projection:${n}:${days}`, PROJECTION_TTL_MS, MAX_STALE_MS * 4, async () => {
      const ctxs = await fetchPerpContexts();
      const top = ctxs.sort((a, b) => b.dayNtlVlm - a.dayNtlVlm).slice(0, n);
      const series: Series[] = [];
      // Sequential, to stay well inside the upstream's rate limits.
      for (const c of top) {
        const candles = await fetchDailyCandles(c.coin, days + 1);
        // Drop the current, still-forming daily candle.
        const closed = candles.filter((k) => k.t + 86_400_000 <= Date.now());
        if (closed.length >= Math.floor(days * 0.6)) series.push({ id: c.coin, points: closed.map((k) => [k.t, k.c]) });
      }
      return { days, ...project(series, 4) };
    });
    return envelope(r, HL_SOURCE);
  } catch (e) {
    return failure(e, HL_SOURCE);
  }
}
