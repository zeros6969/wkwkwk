import "server-only";
import { NextResponse } from "next/server";
import type { CachedResult } from "./cache";
import { UpstreamError } from "./hyperliquid";
import { clientKeyFrom, rateLimit } from "./rateLimit";
import type { MarketEnvelope, MarketErrorBody } from "./types";

export function limited(req: Request): NextResponse | null {
  const rl = rateLimit(clientKeyFrom(req.headers), 60, 60_000);
  if (rl.ok) return null;
  return NextResponse.json<MarketErrorBody>(
    { error: "Too many requests. Please wait before retrying.", source: "qorvant", retryable: true },
    { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) } },
  );
}

export function envelope<T>(r: CachedResult<T>, source: string, endpoint: string): NextResponse {
  const body: MarketEnvelope<T> = {
    source,
    endpoint,
    provenance: "live",
    fetchedAt: new Date(r.fetchedAt).toISOString(),
    ageSeconds: Math.round((Date.now() - r.fetchedAt) / 1000),
    cached: r.cached,
    stale: r.stale,
    warning: r.stale ? `Upstream unavailable (${r.error}). Showing last successful response.` : undefined,
    data: r.value,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

export function failure(e: unknown, source: string): NextResponse {
  const message = e instanceof Error ? e.message : "Unknown upstream error.";
  const retryable = e instanceof UpstreamError ? e.retryable : true;
  return NextResponse.json<MarketErrorBody>({ error: message, source, retryable }, { status: 502, headers: { "Cache-Control": "no-store" } });
}

export const TTL_MS = Math.max(5, Number(process.env.MARKET_CACHE_TTL_SECONDS) || 30) * 1000;
export const MAX_STALE_MS = 15 * 60_000;
