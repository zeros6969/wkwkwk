import { describe, expect, it } from "vitest";
import { analyticLogNormal, runGbm } from "@/lib/engines/gbm";

const base = { s0: 100, mu: 0.08, sigma: 0.4, horizon: 1, paths: 40_000, steps: 32, seed: 11 };

describe("geometric Brownian motion", () => {
  it("terminal mean converges to S0·e^{μT}", () => {
    const r = runGbm(base);
    const exact = 100 * Math.exp(0.08);
    expect(Math.abs(r.terminal.mean - exact)).toBeLessThan(4 * r.standardError);
  });
  it("terminal median matches S0·e^{(μ−σ²/2)T}", () => {
    const r = runGbm(base);
    const exact = 100 * Math.exp(0.08 - 0.08);
    expect(r.terminal.median / exact).toBeCloseTo(1, 1);
    expect(r.analytic.median).toBeCloseTo(exact, 10);
  });
  it("downside probability matches the log-normal CDF", () => {
    const r = runGbm(base);
    expect(Math.abs(r.terminal.probBelowStart - r.analytic.probBelowStart)).toBeLessThan(0.01);
  });
  it("is exactly reproducible under a fixed seed", () => {
    const a = runGbm({ ...base, paths: 2000 });
    const b = runGbm({ ...base, paths: 2000 });
    expect(a.terminal.mean).toBe(b.terminal.mean);
    expect(a.samples[3]).toEqual(b.samples[3]);
  });
  it("collapses to a deterministic path when σ = 0", () => {
    const r = runGbm({ ...base, sigma: 0, paths: 100 });
    expect(r.terminal.min).toBeCloseTo(100 * Math.exp(0.08), 9);
    expect(r.terminal.max).toBeCloseTo(100 * Math.exp(0.08), 9);
  });
  it("bands are ordered and the histogram integrates to ≈ coverage", () => {
    const r = runGbm(base);
    for (const b of r.bands) {
      expect(b.p05).toBeLessThanOrEqual(b.p25);
      expect(b.p25).toBeLessThanOrEqual(b.p50);
      expect(b.p50).toBeLessThanOrEqual(b.p75);
      expect(b.p75).toBeLessThanOrEqual(b.p95);
    }
    const mass = r.histogram.reduce((s, h) => s + h.density * (h.x1 - h.x0), 0);
    expect(mass).toBeGreaterThan(0.98);
    expect(mass).toBeLessThanOrEqual(1.0000001);
  });
  it("analytic CI brackets the median", () => {
    const a = analyticLogNormal(50, 0.1, 0.3, 2, 0.9);
    expect(a.ciLow).toBeLessThan(a.median);
    expect(a.ciHigh).toBeGreaterThan(a.median);
  });
  it("ES ≥ VaR", () => {
    const r = runGbm(base);
    expect(r.terminal.es95).toBeGreaterThanOrEqual(r.terminal.var95);
  });
});
