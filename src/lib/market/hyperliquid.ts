/**
 * Server-side Hyperliquid adapter. Uses the public, documented info endpoint
 * (https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint).
 * Responses are validated with Zod; if the upstream schema changes we fail
 * loudly instead of rendering wrong numbers.
 */
import "server-only";
import { z } from "zod";
import type { BookLevel, Candle, PerpContext } from "./types";

export const HL_SOURCE = "Hyperliquid";
const URL_ = process.env.HYPERLIQUID_INFO_URL || "https://api.hyperliquid.xyz/info";
const TIMEOUT_MS = 8000;

export class UpstreamError extends Error {
  constructor(
    message: string,
    public retryable = true,
  ) {
    super(message);
  }
}

async function post(body: unknown): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(URL_, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (res.status === 429) throw new UpstreamError("Upstream rate limit reached.");
    if (!res.ok) throw new UpstreamError(`Upstream responded with HTTP ${res.status}.`, res.status >= 500);
    return await res.json();
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    if (e instanceof Error && e.name === "AbortError") throw new UpstreamError(`Upstream did not respond within ${TIMEOUT_MS / 1000}s.`);
    throw new UpstreamError("Upstream is unreachable from this server.");
  } finally {
    clearTimeout(timer);
  }
}

const numStr = z.union([z.string(), z.number()]).transform((v) => Number(v));
const nullableNumStr = z.union([z.string(), z.number(), z.null()]).transform((v) => (v === null ? null : Number(v)));

const metaCtxSchema = z.tuple([
  z.object({ universe: z.array(z.object({ name: z.string(), isDelisted: z.boolean().optional() }).passthrough()) }).passthrough(),
  z.array(
    z
      .object({
        funding: numStr,
        openInterest: numStr,
        prevDayPx: numStr,
        dayNtlVlm: numStr,
        premium: nullableNumStr.optional(),
        oraclePx: numStr,
        markPx: numStr,
      })
      .passthrough(),
  ),
]);

export async function fetchPerpContexts(): Promise<PerpContext[]> {
  const raw = await post({ type: "metaAndAssetCtxs" });
  const parsed = metaCtxSchema.safeParse(raw);
  if (!parsed.success) throw new UpstreamError("Unexpected response shape from upstream.", false);
  const [meta, ctxs] = parsed.data;
  return meta.universe
    .map((u, i) => ({ u, c: ctxs[i] }))
    .filter(({ u, c }) => c && !u.isDelisted && Number.isFinite(c.markPx) && c.markPx > 0)
    .map(({ u, c }) => ({
      coin: u.name,
      markPx: c.markPx,
      oraclePx: c.oraclePx,
      funding: c.funding,
      openInterest: c.openInterest,
      prevDayPx: c.prevDayPx,
      dayNtlVlm: c.dayNtlVlm,
      premium: c.premium ?? null,
    }));
}

const candleSchema = z.array(z.object({ t: z.number(), o: numStr, h: numStr, l: numStr, c: numStr, v: numStr }).passthrough());

export async function fetchDailyCandles(coin: string, days: number): Promise<Candle[]> {
  const end = Date.now();
  const start = end - days * 86_400_000;
  const raw = await post({ type: "candleSnapshot", req: { coin, interval: "1d", startTime: start, endTime: end } });
  const parsed = candleSchema.safeParse(raw);
  if (!parsed.success) throw new UpstreamError("Unexpected candle response from upstream.", false);
  return parsed.data.map((k) => ({ t: k.t, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v }));
}

const bookSchema = z.object({
  coin: z.string(),
  time: z.number(),
  levels: z.tuple([z.array(z.object({ px: numStr, sz: numStr, n: z.number() })), z.array(z.object({ px: numStr, sz: numStr, n: z.number() }))]),
});

export async function fetchBook(coin: string): Promise<{ time: number; bids: BookLevel[]; asks: BookLevel[] }> {
  const raw = await post({ type: "l2Book", coin });
  const parsed = bookSchema.safeParse(raw);
  if (!parsed.success) throw new UpstreamError("Unexpected order book response from upstream.", false);
  return { time: parsed.data.time, bids: parsed.data.levels[0], asks: parsed.data.levels[1] };
}
