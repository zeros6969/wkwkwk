/**
 * Atlas: place every perpetual market on a compass rose.
 *
 *   east / west   : 24h price change (up / down)
 *   north / south : funding rate (longs pay / shorts pay)
 *
 * Both axes are stretched with asinh, which is linear near zero and
 * logarithmic in the tails, the way Mercator's projection keeps local shapes
 * while giving room to the extremes.
 */

export interface PerpContext {
  coin: string;
  markPx: number;
  oraclePx: number;
  /** Hourly funding rate as reported by Hyperliquid. */
  funding: number;
  /** Open interest in coins. */
  openInterest: number;
  prevDayPx: number;
  /** 24h notional volume in USD. */
  dayNtlVlm: number;
  premium: number | null;
}

export type Quarter = "NE" | "NW" | "SE" | "SW";

export const QUARTERS: Record<Quarter, { name: string; reading: string }> = {
  NE: { name: "North-east", reading: "Price up, longs paying funding: momentum with a crowded long side." },
  NW: { name: "North-west", reading: "Price down, longs still paying: longs holding against the move." },
  SE: { name: "South-east", reading: "Price up, shorts paying: shorts leaning against a rising market." },
  SW: { name: "South-west", reading: "Price down, shorts paying: bearish consensus." },
};

export interface AtlasPoint {
  coin: string;
  change24h: number;
  /** Funding annualised as a simple rate: hourly * 24 * 365. */
  fundingAnnual: number;
  oiUsd: number;
  volumeUsd: number;
  /** (mark - oracle) / oracle. */
  basis: number;
  quarter: Quarter;
  /** Distance from the origin on the stretched map, a rough "how extreme" score. */
  extremity: number;
}

/** asinh stretch: linear for |v| << scale, logarithmic beyond. */
export const stretch = (v: number, scale: number) => Math.asinh(v / scale);
export const unstretch = (u: number, scale: number) => Math.sinh(u) * scale;

export const CHANGE_SCALE = 0.02; // 2% daily move
export const FUNDING_SCALE = 0.1; // 10% annualised

export function toPoint(c: PerpContext): AtlasPoint | null {
  if (!(c.markPx > 0) || !(c.prevDayPx > 0)) return null;
  const change24h = c.markPx / c.prevDayPx - 1;
  const fundingAnnual = c.funding * 24 * 365;
  const quarter: Quarter = fundingAnnual > 0 ? (change24h >= 0 ? "NE" : "NW") : change24h >= 0 ? "SE" : "SW";
  const ex = Math.hypot(stretch(change24h, CHANGE_SCALE), stretch(fundingAnnual, FUNDING_SCALE));
  return {
    coin: c.coin,
    change24h,
    fundingAnnual,
    oiUsd: c.openInterest * c.markPx,
    volumeUsd: c.dayNtlVlm,
    basis: c.oraclePx > 0 ? (c.markPx - c.oraclePx) / c.oraclePx : 0,
    quarter,
    extremity: ex,
  };
}

export interface AtlasSummary {
  points: AtlasPoint[];
  counts: Record<Quarter, number>;
  /** Open-interest-weighted share of each quarter. */
  oiShare: Record<Quarter, number>;
  /** OI-weighted mean annualised funding. */
  weightedFunding: number;
  /** Share of markets up on the day. */
  breadth: number;
  totalOi: number;
  totalVolume: number;
}

export function buildAtlas(ctxs: PerpContext[], opts: { minVolumeUsd?: number; limit?: number } = {}): AtlasSummary {
  const minVol = opts.minVolumeUsd ?? 0;
  let points = ctxs
    .map(toPoint)
    .filter((p): p is AtlasPoint => p !== null && p.volumeUsd >= minVol)
    .sort((a, b) => b.volumeUsd - a.volumeUsd);
  if (opts.limit) points = points.slice(0, opts.limit);
  const counts: Record<Quarter, number> = { NE: 0, NW: 0, SE: 0, SW: 0 };
  const oi: Record<Quarter, number> = { NE: 0, NW: 0, SE: 0, SW: 0 };
  let totalOi = 0,
    totalVolume = 0,
    fw = 0,
    up = 0;
  for (const p of points) {
    counts[p.quarter]++;
    oi[p.quarter] += p.oiUsd;
    totalOi += p.oiUsd;
    totalVolume += p.volumeUsd;
    fw += p.fundingAnnual * p.oiUsd;
    if (p.change24h > 0) up++;
  }
  const oiShare = Object.fromEntries((Object.keys(oi) as Quarter[]).map((q) => [q, totalOi > 0 ? oi[q] / totalOi : 0])) as Record<Quarter, number>;
  return {
    points,
    counts,
    oiShare,
    weightedFunding: totalOi > 0 ? fw / totalOi : 0,
    breadth: points.length ? up / points.length : 0,
    totalOi,
    totalVolume,
  };
}
