import { describe, expect, it } from "vitest";
import { analyzePortfolio, ILLUSTRATIVE_PORTFOLIO, validateCorrelation } from "@/lib/engines/portfolio";
import { normInv, normPdf } from "@/lib/engines/stats";

const params = { ...ILLUSTRATIVE_PORTFOLIO, confidence: 0.95, horizon: 1, mcPaths: 100_000, seed: 5 };

describe("portfolio analytics", () => {
  it("single asset reproduces its own moments and closed-form VaR/ES", () => {
    const r = analyzePortfolio({ assets: [{ name: "x", weight: 1, mu: 0.1, sigma: 0.2 }], correlation: [[1]], confidence: 0.99, horizon: 1, mcPaths: 1000, seed: 1 });
    expect(r.expectedReturn).toBeCloseTo(0.1, 12);
    expect(r.volatility).toBeCloseTo(0.2, 12);
    const z = normInv(0.99);
    expect(r.varParametric).toBeCloseTo(-(0.1 - z * 0.2), 10);
    expect(r.esParametric).toBeCloseTo(-(0.1 - (0.2 * normPdf(z)) / 0.01), 10);
  });
  it("risk contributions sum to portfolio volatility", () => {
    const r = analyzePortfolio(params);
    const s = r.riskContribution.reduce((a, c) => a + c.absolute, 0);
    expect(s).toBeCloseTo(r.volatility, 12);
    expect(r.riskContribution.reduce((a, c) => a + c.percent, 0)).toBeCloseTo(1, 12);
  });
  it("two uncorrelated equal assets: σ_p = σ/√2, DR = √2", () => {
    const r = analyzePortfolio({
      assets: [
        { name: "a", weight: 0.5, mu: 0, sigma: 0.3 },
        { name: "b", weight: 0.5, mu: 0, sigma: 0.3 },
      ],
      correlation: [
        [1, 0],
        [0, 1],
      ],
      confidence: 0.95,
      horizon: 1,
      mcPaths: 1000,
      seed: 1,
    });
    expect(r.volatility).toBeCloseTo(0.3 / Math.SQRT2, 12);
    expect(r.diversificationRatio).toBeCloseTo(Math.SQRT2, 12);
    expect(r.effectiveHoldings).toBeCloseTo(2, 12);
  });
  it("Monte Carlo VaR/ES agree with the parametric values", () => {
    const r = analyzePortfolio(params);
    expect(Math.abs(r.varMonteCarlo - r.varParametric)).toBeLessThan(0.01);
    expect(Math.abs(r.esMonteCarlo - r.esParametric)).toBeLessThan(0.015);
    expect(r.esParametric).toBeGreaterThan(r.varParametric);
  });
  it("rejects non positive-definite correlation", () => {
    const bad = [
      [1, 0.9, -0.9],
      [0.9, 1, 0.9],
      [-0.9, 0.9, 1],
    ];
    expect(validateCorrelation(bad)).toMatch(/positive definite/);
    expect(() => analyzePortfolio({ ...params, assets: params.assets.slice(0, 3), correlation: bad })).toThrow();
  });
});
