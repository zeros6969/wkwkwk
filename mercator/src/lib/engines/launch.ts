/**
 * Launch-curve model for a token whose whole supply is placed, single-sided,
 * in one concentrated-liquidity position (Uniswap v3/v4 math).
 *
 * Price p = quote per token. The position spans [pa, pb]. At launch the pool
 * price sits at pa, so the position holds only tokens. Buyers push the price
 * up along the curve; there is no bonding curve and no separate liquidity
 * provider. This matches the publicly described Montra launch shape (token and
 * pool created in one transaction, full supply in a locked liquidity position),
 * but every parameter here is a user input: the model does not claim to know
 * Montra's exact range, fee or starting valuation.
 *
 * Fees are charged on the input amount and accrue outside the position (as in
 * Uniswap v3/v4), so they do not move the price.
 */

export interface LaunchParams {
  /** Tokens placed in the position (usually the whole supply). */
  supply: number;
  /** Fully diluted valuation, in quote units, at the start of the range. */
  startFdv: number;
  /** Fully diluted valuation at the end of the range. */
  maxFdv: number;
  /** Swap fee in basis points, charged on input. */
  feeBps: number;
}

export interface PoolState {
  supply: number;
  L: number;
  sqrtPa: number;
  sqrtPb: number;
  sqrtP: number;
  fee: number;
}

export interface TradeResult {
  side: "buy" | "sell";
  amountIn: number;
  /** Part of the input actually used (less than amountIn if the range end was hit). */
  amountUsed: number;
  feePaid: number;
  amountOut: number;
  priceBefore: number;
  priceAfter: number;
  /** Average execution price in quote per token, fee included. */
  avgPrice: number;
  /** priceAfter / priceBefore - 1. */
  priceImpact: number;
  /** Ratio of average execution price to the pre-trade spot price, minus 1 (signed). */
  slippage: number;
  /** True when the trade was cut short at an end of the range. */
  capped: boolean;
  state: PoolState;
}

export function validateParams(p: LaunchParams): string | null {
  if (!(p.supply > 0) || !Number.isFinite(p.supply)) return "Supply must be a positive number.";
  if (!(p.startFdv > 0) || !Number.isFinite(p.startFdv)) return "Starting FDV must be a positive number.";
  if (!(p.maxFdv > p.startFdv) || !Number.isFinite(p.maxFdv)) return "Range-end FDV must be greater than starting FDV.";
  if (!(p.feeBps >= 0 && p.feeBps < 10_000)) return "Fee must be between 0 and 9,999 bps.";
  return null;
}

export function createPool(p: LaunchParams): PoolState {
  const err = validateParams(p);
  if (err) throw new Error(err);
  const pa = p.startFdv / p.supply;
  const pb = p.maxFdv / p.supply;
  const sqrtPa = Math.sqrt(pa);
  const sqrtPb = Math.sqrt(pb);
  const L = p.supply / (1 / sqrtPa - 1 / sqrtPb);
  return { supply: p.supply, L, sqrtPa, sqrtPb, sqrtP: sqrtPa, fee: p.feeBps / 10_000 };
}

export const price = (s: PoolState) => s.sqrtP * s.sqrtP;
export const fdv = (s: PoolState) => price(s) * s.supply;
/** Tokens still held by the position. */
export const tokensInPool = (s: PoolState) => s.L * (1 / s.sqrtP - 1 / s.sqrtPb);
/** Quote held by the position (excludes fees). */
export const quoteInPool = (s: PoolState) => s.L * (s.sqrtP - s.sqrtPa);
/** Tokens held outside the position, i.e. by buyers. */
export const circulating = (s: PoolState) => s.supply - tokensInPool(s);

export function buy(s: PoolState, quoteIn: number): TradeResult {
  if (!(quoteIn >= 0)) throw new Error("Buy amount must be non-negative.");
  const before = price(s);
  const maxEff = s.L * (s.sqrtPb - s.sqrtP);
  let eff = quoteIn * (1 - s.fee);
  let capped = false;
  if (eff > maxEff) {
    eff = maxEff;
    capped = true;
  }
  const used = s.fee < 1 ? eff / (1 - s.fee) : 0;
  const sqrtNext = capped ? s.sqrtPb : s.sqrtP + eff / s.L;
  const out = s.L * (1 / s.sqrtP - 1 / sqrtNext);
  const next: PoolState = { ...s, sqrtP: sqrtNext };
  const after = price(next);
  const avg = out > 0 ? used / out : before;
  return {
    side: "buy",
    amountIn: quoteIn,
    amountUsed: used,
    feePaid: used - eff,
    amountOut: out,
    priceBefore: before,
    priceAfter: after,
    avgPrice: avg,
    priceImpact: after / before - 1,
    slippage: avg / before - 1,
    capped,
    state: next,
  };
}

export function sell(s: PoolState, tokensIn: number): TradeResult {
  if (!(tokensIn >= 0)) throw new Error("Sell amount must be non-negative.");
  const before = price(s);
  const maxEff = s.L * (1 / s.sqrtPa - 1 / s.sqrtP);
  let eff = tokensIn * (1 - s.fee);
  let capped = false;
  if (eff > maxEff) {
    eff = maxEff;
    capped = true;
  }
  const used = s.fee < 1 ? eff / (1 - s.fee) : 0;
  const sqrtNext = capped ? s.sqrtPa : 1 / (1 / s.sqrtP + eff / s.L);
  const out = s.L * (s.sqrtP - sqrtNext);
  const next: PoolState = { ...s, sqrtP: sqrtNext };
  const after = price(next);
  const avg = used > 0 ? out / used : before;
  return {
    side: "sell",
    amountIn: tokensIn,
    amountUsed: used,
    feePaid: used - eff,
    amountOut: out,
    priceBefore: before,
    priceAfter: after,
    avgPrice: avg,
    priceImpact: after / before - 1,
    slippage: avg / before - 1,
    capped,
    state: next,
  };
}

/** Gross quote (fee included) a buyer must spend to move the pool to a target FDV. */
export function quoteToReachFdv(s: PoolState, targetFdv: number): number {
  const target = Math.sqrt(targetFdv / s.supply);
  if (target <= s.sqrtP) return 0;
  if (target > s.sqrtPb) return Infinity;
  return (s.L * (target - s.sqrtP)) / (1 - s.fee);
}

export interface CurvePoint {
  quoteIn: number;
  fdv: number;
  price: number;
  /** Share of supply held outside the pool. */
  sold: number;
}

/** FDV and share of supply sold as cumulative gross buy volume grows from 0 to maxQuote. */
export function curve(s: PoolState, maxQuote: number, n = 120): CurvePoint[] {
  const pts: CurvePoint[] = [];
  for (let i = 0; i <= n; i++) {
    const q = (maxQuote * i) / n;
    const r = buy(s, q);
    pts.push({ quoteIn: q, fdv: fdv(r.state), price: price(r.state), sold: circulating(r.state) / s.supply });
  }
  return pts;
}

export type Trade = { side: "buy" | "sell"; amount: number; label?: string };

export interface TapeRow extends TradeResult {
  label?: string;
  fdvAfter: number;
  soldAfter: number;
}

/** Run a sequence of trades against a fresh pool. */
export function runTape(p: LaunchParams, trades: Trade[]): { rows: TapeRow[]; final: PoolState } {
  let s = createPool(p);
  const rows: TapeRow[] = [];
  for (const t of trades) {
    const r = t.side === "buy" ? buy(s, t.amount) : sell(s, t.amount);
    s = r.state;
    rows.push({ ...r, label: t.label, fdvAfter: fdv(s), soldAfter: circulating(s) / s.supply });
  }
  return { rows, final: s };
}
