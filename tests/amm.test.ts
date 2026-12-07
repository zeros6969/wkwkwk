import { describe, expect, it } from "vitest";
import { analyzeAmm, depthForPriceMove, swap } from "@/lib/engines/amm";

describe("constant-product AMM", () => {
  it("preserves k exactly with zero fee", () => {
    const r = swap(1000, 2_000_000, 10, 0, "sellBase");
    expect(r.kAfter).toBeCloseTo(r.kBefore, 4);
  });
  it("increases k when a fee is charged", () => {
    const r = swap(1000, 2_000_000, 10, 0.003, "sellBase");
    expect(r.kAfter).toBeGreaterThan(r.kBefore);
  });
  it("matches the closed-form output", () => {
    const r = swap(1000, 2_000_000, 10, 0.003, "sellBase");
    const eff = 10 * 0.997;
    expect(r.amountOut).toBeCloseTo((2_000_000 * eff) / (1000 + eff), 8);
  });
  it("price impact equals Δx/(x+Δx) without fees", () => {
    const r = swap(1000, 2_000_000, 50, 0, "sellBase");
    expect(r.priceImpact).toBeCloseTo(50 / 1050, 12);
    expect(r.efficiency).toBeCloseTo(1 - 50 / 1050, 12);
  });
  it("is symmetric between directions", () => {
    const a = swap(1000, 1000, 10, 0, "sellBase");
    const b = swap(1000, 1000, 10, 0, "buyBase");
    expect(a.amountOut).toBeCloseTo(b.amountOut, 12);
  });
  it("depthForPriceMove moves the marginal price by the requested amount", () => {
    const size = depthForPriceMove(1000, 0.02, 0.003);
    const r = swap(1000, 2_000_000, size, 0.003, "sellBase");
    // fee stays in the pool so the realised move is slightly smaller than the effective-input move
    const effMove = Math.pow(1000 / (1000 + size * 0.997), 2) - 1;
    expect(effMove).toBeCloseTo(-0.02, 10);
    expect(r.priceDisplacement).toBeLessThan(0);
  });
  it("liquidity withdrawal increases price impact", () => {
    const a = analyzeAmm({ reserveBase: 1000, reserveQuote: 2_000_000, tradeSize: 20, fee: 0.003, withdrawal: 0.5, direction: "sellBase" });
    expect(a.stressed.priceImpact).toBeGreaterThan(a.baseline.priceImpact);
    expect(a.withdrawnReserves.base).toBeCloseTo(500, 9);
    for (const p of a.impactCurve) expect(p.stressed).toBeGreaterThanOrEqual(p.baseline - 1e-15);
  });
});
