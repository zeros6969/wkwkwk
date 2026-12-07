import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/engines/rng";
import { correlation, mean, normCdf, normInv, quantile, stdev } from "@/lib/engines/stats";

describe("rng", () => {
  it("is reproducible for a given seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it("differs across seeds", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it("produces standard normal moments", () => {
    const r = createRng(7);
    const xs = Array.from({ length: 200_000 }, () => r.normal());
    expect(mean(xs)).toBeCloseTo(0, 2);
    expect(stdev(xs)).toBeCloseTo(1, 2);
  });
  it("produces uniforms in [0,1)", () => {
    const r = createRng(3);
    for (let i = 0; i < 10_000; i++) {
      const u = r.next();
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThan(1);
    }
  });
});

describe("normal distribution", () => {
  it("cdf matches known values", () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 7);
    expect(normCdf(1.959963985)).toBeCloseTo(0.975, 6);
    expect(normCdf(-1.644853627)).toBeCloseTo(0.05, 6);
  });
  it("inverse cdf inverts cdf", () => {
    for (const p of [0.001, 0.01, 0.05, 0.3, 0.5, 0.8, 0.95, 0.999]) expect(normCdf(normInv(p))).toBeCloseTo(p, 6);
    expect(normInv(0.975)).toBeCloseTo(1.959964, 5);
  });
});

describe("descriptive statistics", () => {
  it("quantile interpolates linearly", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([5, 1, 3], 0)).toBe(1);
  });
  it("correlation of perfectly linear series is 1", () => {
    expect(correlation([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1, 12);
    expect(correlation([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1, 12);
  });
});
