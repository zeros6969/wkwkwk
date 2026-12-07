/**
 * Liquidity Intelligence — constant-product AMM (x · y = k).
 *
 * Reserves: x units of the base asset, y units of the quote asset.
 * Spot price of base in quote: p = y / x.
 * A trade of Δx base in (fee f charged on input):
 *   Δx_eff = Δx (1 − f)
 *   Δy     = y · Δx_eff / (x + Δx_eff)
 * The fee stays in the pool, so k grows slightly after each trade.
 */

export type TradeDirection = "sellBase" | "buyBase";

export interface AmmParams {
  /** Base asset reserve x (> 0). */
  reserveBase: number;
  /** Quote asset reserve y (> 0). */
  reserveQuote: number;
  /** Trade size, denominated in the input asset. */
  tradeSize: number;
  /** Fee as a decimal, e.g. 0.003. */
  fee: number;
  /** Fraction of liquidity withdrawn before the trade, in [0, 1). */
  withdrawal: number;
  direction: TradeDirection;
}

export interface SwapResult {
  amountIn: number;
  amountOut: number;
  spotBefore: number;
  spotAfter: number;
  /** Average execution price, quote per base. */
  executionPrice: number;
  /** Price impact excluding the fee (decimal, positive = worse for trader). */
  priceImpact: number;
  /** Fee cost as share of ideal output. */
  feeCost: number;
  /** Output received / output at spot with zero fee and zero impact. */
  efficiency: number;
  reservesBefore: { base: number; quote: number };
  reservesAfter: { base: number; quote: number };
  kBefore: number;
  kAfter: number;
  /** Relative change of each reserve. */
  baseShift: number;
  quoteShift: number;
  /** Relative move of the marginal price. */
  priceDisplacement: number;
}

/** Execute a swap against reserves. Inputs must be validated beforehand. */
export function swap(base: number, quote: number, amountIn: number, fee: number, direction: TradeDirection): SwapResult {
  const spotBefore = quote / base;
  const effIn = amountIn * (1 - fee);
  let amountOut: number;
  let newBase: number;
  let newQuote: number;
  let ideal: number;
  let noFeeOut: number;
  if (direction === "sellBase") {
    amountOut = (quote * effIn) / (base + effIn);
    noFeeOut = (quote * amountIn) / (base + amountIn);
    newBase = base + amountIn;
    newQuote = quote - amountOut;
    ideal = amountIn * spotBefore;
  } else {
    amountOut = (base * effIn) / (quote + effIn);
    noFeeOut = (base * amountIn) / (quote + amountIn);
    newQuote = quote + amountIn;
    newBase = base - amountOut;
    ideal = amountIn / spotBefore;
  }
  const spotAfter = newQuote / newBase;
  const executionPrice = direction === "sellBase" ? amountOut / amountIn : amountIn / amountOut;
  // Impact excluding fee: shortfall of the no-fee fill relative to a fill at spot.
  const priceImpact = ideal > 0 ? 1 - noFeeOut / ideal : 0;
  const efficiency = ideal > 0 ? amountOut / ideal : 0;
  return {
    amountIn,
    amountOut,
    spotBefore,
    spotAfter,
    executionPrice,
    priceImpact,
    feeCost: ideal > 0 ? (noFeeOut - amountOut) / ideal : 0,
    efficiency,
    reservesBefore: { base, quote },
    reservesAfter: { base: newBase, quote: newQuote },
    kBefore: base * quote,
    kAfter: newBase * newQuote,
    baseShift: newBase / base - 1,
    quoteShift: newQuote / quote - 1,
    priceDisplacement: spotAfter / spotBefore - 1,
  };
}

/**
 * Input size (pre-fee) that moves the marginal price by `delta` (decimal),
 * derived from p₁/p₀ = (x / (x + Δx_eff))² for a base sale.
 */
export function depthForPriceMove(reserveIn: number, delta: number, fee: number): number {
  if (delta <= 0 || delta >= 1) return NaN;
  const effIn = reserveIn * (1 / Math.sqrt(1 - delta) - 1);
  return effIn / (1 - fee);
}

export interface AmmAnalysis {
  baseline: SwapResult;
  stressed: SwapResult;
  withdrawnReserves: { base: number; quote: number };
  depth: { move: number; baseline: number; stressed: number }[];
  impactCurve: { sizePct: number; size: number; baseline: number; stressed: number }[];
}

export function analyzeAmm(p: AmmParams): AmmAnalysis {
  const keep = 1 - p.withdrawal;
  const wBase = p.reserveBase * keep;
  const wQuote = p.reserveQuote * keep;
  const baseline = swap(p.reserveBase, p.reserveQuote, p.tradeSize, p.fee, p.direction);
  const stressed = swap(wBase, wQuote, p.tradeSize, p.fee, p.direction);
  const inReserve = p.direction === "sellBase" ? p.reserveBase : p.reserveQuote;
  const moves = [0.005, 0.01, 0.02, 0.05, 0.1];
  const depth = moves.map((m) => ({
    move: m,
    baseline: depthForPriceMove(inReserve, m, p.fee),
    stressed: depthForPriceMove(inReserve * keep, m, p.fee),
  }));
  const impactCurve = Array.from({ length: 41 }, (_, i) => {
    const sizePct = (i / 40) * 0.5; // up to 50 % of the (baseline) input reserve
    const size = sizePct * inReserve;
    if (size === 0) return { sizePct, size, baseline: 0, stressed: 0 };
    return {
      sizePct,
      size,
      baseline: swap(p.reserveBase, p.reserveQuote, size, p.fee, p.direction).priceImpact,
      stressed: swap(wBase, wQuote, size, p.fee, p.direction).priceImpact,
    };
  });
  return { baseline, stressed, withdrawnReserves: { base: wBase, quote: wQuote }, depth, impactCurve };
}
