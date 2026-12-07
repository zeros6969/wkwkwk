/** Statistics over public market data (daily candles, order books). */
import { correlation, quantileSorted, stdev } from "./stats";

export function logReturns(closes: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < closes.length; i++) if (closes[i] > 0 && closes[i - 1] > 0) out.push(Math.log(closes[i] / closes[i - 1]));
  return out;
}

/** Rolling annualised volatility of daily log returns (365-day year for 24/7 markets). */
export function rollingVol(returns: number[], window: number, periodsPerYear = 365): (number | null)[] {
  return returns.map((_, i) => (i + 1 < window ? null : stdev(returns.slice(i + 1 - window, i + 1)) * Math.sqrt(periodsPerYear)));
}

export type Regime = "low" | "normal" | "high";

/** Classify the latest rolling volatility by tercile of its own history. */
export function volRegime(series: (number | null)[]): { regime: Regime; current: number; percentile: number; p33: number; p67: number } | null {
  const vals = series.filter((v): v is number => v !== null && Number.isFinite(v));
  if (vals.length < 10) return null;
  const current = vals[vals.length - 1];
  const sorted = Float64Array.from(vals).sort();
  const p33 = quantileSorted(sorted, 1 / 3);
  const p67 = quantileSorted(sorted, 2 / 3);
  const below = vals.filter((v) => v <= current).length;
  return { regime: current <= p33 ? "low" : current >= p67 ? "high" : "normal", current, percentile: below / vals.length, p33, p67 };
}

/** Pairwise correlation of aligned return series (aligned by candle open time). */
export function alignedCorrelation(series: { t: number; c: number }[][]): { matrix: number[][]; observations: number } {
  const maps = series.map((s) => new Map(s.map((k) => [k.t, k.c])));
  const common = [...maps[0].keys()].filter((t) => maps.every((m) => m.has(t))).sort((a, b) => a - b);
  const rets = maps.map((m) => logReturns(common.map((t) => m.get(t)!)));
  const matrix = rets.map((a, i) => rets.map((b, j) => (i === j ? 1 : correlation(a, b))));
  return { matrix, observations: Math.max(0, common.length - 1) };
}

export function periodReturn(closes: number[], days: number): number | null {
  if (closes.length <= days) return null;
  const a = closes[closes.length - 1 - days];
  const b = closes[closes.length - 1];
  return a > 0 ? b / a - 1 : null;
}

/** Order-book imbalance within ±band of mid: (bid depth − ask depth) / (bid + ask), in quote notional. */
export function bookImbalance(bids: { px: number; sz: number }[], asks: { px: number; sz: number }[], band: number) {
  if (!bids.length || !asks.length) return null;
  const mid = (bids[0].px + asks[0].px) / 2;
  const bid = bids.filter((l) => l.px >= mid * (1 - band)).reduce((s, l) => s + l.px * l.sz, 0);
  const ask = asks.filter((l) => l.px <= mid * (1 + band)).reduce((s, l) => s + l.px * l.sz, 0);
  const tot = bid + ask;
  return { mid, spread: (asks[0].px - bids[0].px) / mid, bidDepth: bid, askDepth: ask, imbalance: tot > 0 ? (bid - ask) / tot : 0 };
}

/** Hourly funding rate → simple annualised rate. */
export const annualiseHourlyFunding = (f: number) => f * 24 * 365;
