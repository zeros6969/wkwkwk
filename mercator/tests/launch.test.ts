import { describe, expect, it } from "vitest";
import { buy, circulating, createPool, curve, fdv, price, quoteInPool, quoteToReachFdv, runTape, sell, tokensInPool, validateParams } from "@/lib/engines/launch";

const P = { supply: 1_000_000_000, startFdv: 10, maxFdv: 1e9, feeBps: 100 };

describe("launch curve", () => {
  it("starts at the bottom of the range with the whole supply in the pool", () => {
    const s = createPool(P);
    expect(fdv(s)).toBeCloseTo(10, 9);
    expect(tokensInPool(s) / P.supply).toBeCloseTo(1, 12);
    expect(quoteInPool(s)).toBeCloseTo(0, 12);
    expect(circulating(s)).toBeCloseTo(0, 3);
  });

  it("conserves value: quote added to the pool equals net input after fees", () => {
    const s = createPool(P);
    const r = buy(s, 3);
    expect(quoteInPool(r.state)).toBeCloseTo(3 * 0.99, 9);
    expect(r.feePaid).toBeCloseTo(0.03, 12);
    expect(tokensInPool(s) - tokensInPool(r.state)).toBeCloseTo(r.amountOut, 3);
  });

  it("matches the closed form for quote needed to reach a target FDV", () => {
    const s = createPool({ ...P, maxFdv: 1e18, feeBps: 0 });
    const target = 1000;
    const q = quoteToReachFdv(s, target);
    const r = buy(s, q);
    expect(fdv(r.state)).toBeCloseTo(target, 6);
    // With pb -> infinity, L ~ S*sqrt(pa) and quote ~ sqrt(F0)*(sqrt(F)-sqrt(F0)).
    expect(q).toBeCloseTo(Math.sqrt(10) * (Math.sqrt(1000) - Math.sqrt(10)), 3);
  });

  it("buy then sell of the bought tokens round-trips to the start price with no fee", () => {
    const s = createPool({ ...P, feeBps: 0 });
    const b = buy(s, 5);
    const sl = sell(b.state, b.amountOut);
    expect(price(sl.state)).toBeCloseTo(price(s), 12);
    expect(sl.amountOut).toBeCloseTo(5, 9);
  });

  it("caps sells at the bottom of the range", () => {
    const s = createPool(P);
    const b = buy(s, 1);
    const sl = sell(b.state, b.amountOut * 10);
    expect(sl.capped).toBe(true);
    expect(price(sl.state)).toBeCloseTo(price(s), 12);
  });

  it("caps buys at the top of the range", () => {
    const s = createPool({ ...P, maxFdv: 100 });
    const r = buy(s, 1e9);
    expect(r.capped).toBe(true);
    expect(fdv(r.state)).toBeCloseTo(100, 6);
    expect(tokensInPool(r.state)).toBeCloseTo(0, 3);
  });

  it("price impact grows with size and is positive for buys, negative for sells", () => {
    const s = createPool(P);
    const a = buy(s, 1);
    const b = buy(s, 10);
    expect(b.priceImpact).toBeGreaterThan(a.priceImpact);
    expect(a.priceImpact).toBeGreaterThan(0);
    expect(sell(a.state, a.amountOut / 2).priceImpact).toBeLessThan(0);
  });

  it("produces a monotone curve", () => {
    const pts = curve(createPool(P), 100, 50);
    for (let i = 1; i < pts.length; i++) {
      expect(pts[i].fdv).toBeGreaterThanOrEqual(pts[i - 1].fdv);
      expect(pts[i].sold).toBeGreaterThanOrEqual(pts[i - 1].sold);
    }
  });

  it("runs a tape of trades in order", () => {
    const { rows } = runTape(P, [
      { side: "buy", amount: 1 },
      { side: "buy", amount: 2 },
      { side: "sell", amount: 1e6 },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[1].priceBefore).toBeCloseTo(rows[0].priceAfter, 15);
  });

  it("rejects bad parameters", () => {
    expect(validateParams({ ...P, maxFdv: 5 })).toMatch(/greater/);
    expect(() => createPool({ ...P, supply: 0 })).toThrow();
  });
});
