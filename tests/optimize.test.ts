import { describe, expect, it } from "vitest";
import { covarianceFromCorrelation } from "@/lib/engines/linalg";
import { annealQubo, boundsFeasible, bruteForceQubo, buildSelectionQubo, optimize, projectCappedSimplex, quboEnergy } from "@/lib/engines/optimize";
import { createRng } from "@/lib/engines/rng";

const full = (n: number) => ({ lo: new Array(n).fill(0), hi: new Array(n).fill(1) });

describe("capped-simplex projection", () => {
  it("returns a feasible point", () => {
    const b = { lo: [0, 0.1, 0], hi: [0.5, 1, 0.3] };
    const w = projectCappedSimplex([2, -1, 0.7], b);
    expect(w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10);
    w.forEach((x, i) => {
      expect(x).toBeGreaterThanOrEqual(b.lo[i] - 1e-12);
      expect(x).toBeLessThanOrEqual(b.hi[i] + 1e-12);
    });
  });
  it("is idempotent on feasible points", () => {
    const w = projectCappedSimplex([0.2, 0.3, 0.5], full(3));
    expect(w[0]).toBeCloseTo(0.2, 10);
    expect(w[2]).toBeCloseTo(0.5, 10);
  });
  it("detects infeasible bounds", () => {
    expect(boundsFeasible({ lo: [0.6, 0.6], hi: [1, 1] })).toMatch(/infeasible/);
    expect(boundsFeasible({ lo: [0, 0], hi: [0.4, 0.4] })).toMatch(/infeasible/);
  });
});

describe("mean–variance optimisation", () => {
  it("matches the closed-form 2-asset minimum-variance portfolio", () => {
    const s1 = 0.2;
    const s2 = 0.3;
    const rho = 0.25;
    const cov = covarianceFromCorrelation([s1, s2], [
      [1, rho],
      [rho, 1],
    ]);
    const r = optimize({ mu: [0.05, 0.1], cov, bounds: full(2), riskFree: 0, objective: "minVariance" });
    const w1 = (s2 * s2 - rho * s1 * s2) / (s1 * s1 + s2 * s2 - 2 * rho * s1 * s2);
    expect(r.optimal.w[0]).toBeCloseTo(w1, 6);
  });
  it("matches the unconstrained tangency portfolio when bounds are slack", () => {
    // Uncorrelated assets: tangency w ∝ Σ⁻¹(μ − rf)
    const mu = [0.08, 0.12, 0.1];
    const sig = [0.2, 0.3, 0.25];
    const cov = covarianceFromCorrelation(sig, [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    const rf = 0.02;
    const raw = mu.map((m, i) => (m - rf) / (sig[i] * sig[i]));
    const tot = raw.reduce((s, x) => s + x, 0);
    const r = optimize({ mu, cov, bounds: full(3), riskFree: rf, objective: "maxSharpe" });
    raw.forEach((x, i) => expect(r.optimal.w[i]).toBeCloseTo(x / tot, 3));
  });
  it("respects box constraints", () => {
    const cov = covarianceFromCorrelation([0.2, 0.3, 0.5], [
      [1, 0.3, 0.2],
      [0.3, 1, 0.4],
      [0.2, 0.4, 1],
    ]);
    const b = { lo: [0.1, 0.1, 0.1], hi: [0.5, 0.5, 0.5] };
    const r = optimize({ mu: [0.05, 0.1, 0.3], cov, bounds: b, riskFree: 0.01, objective: "maxSharpe" });
    r.optimal.w.forEach((w, i) => {
      expect(w).toBeGreaterThanOrEqual(b.lo[i] - 1e-9);
      expect(w).toBeLessThanOrEqual(b.hi[i] + 1e-9);
    });
    expect(r.optimal.w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 9);
  });
  it("hits a target return and the frontier is monotone", () => {
    const cov = covarianceFromCorrelation([0.2, 0.3, 0.5], [
      [1, 0.3, 0.2],
      [0.3, 1, 0.4],
      [0.2, 0.4, 1],
    ]);
    const r = optimize({ mu: [0.05, 0.1, 0.2], cov, bounds: full(3), riskFree: 0, objective: "targetReturn", targetReturn: 0.12 });
    expect(r.optimal.ret).toBeCloseTo(0.12, 5);
    for (let i = 1; i < r.frontier.length; i++) {
      expect(r.frontier[i].ret).toBeGreaterThanOrEqual(r.frontier[i - 1].ret - 1e-8);
      expect(r.frontier[i].vol).toBeGreaterThanOrEqual(r.frontier[i - 1].vol - 1e-8);
    }
    expect(() => optimize({ mu: [0.05, 0.1, 0.2], cov, bounds: full(3), riskFree: 0, objective: "targetReturn", targetReturn: 0.5 })).toThrow(/exceeds/);
  });
});

describe("QUBO selection", () => {
  const mu = [0.05, 0.12, 0.08, 0.2, 0.15, 0.03];
  const sig = [0.1, 0.4, 0.2, 0.8, 0.5, 0.05];
  const corr = mu.map((_, i) => mu.map((__, j) => (i === j ? 1 : 0.3)));
  const cov = covarianceFromCorrelation(sig, corr);
  it("energy equals the explicit objective for feasible selections", () => {
    const k = 3;
    const lambda = 2;
    const m = buildSelectionQubo(mu, cov, k, lambda);
    const x = [1, 0, 1, 0, 1, 0];
    const w = x.map((v) => v / k);
    let risk = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) risk += w[i] * w[j] * cov[i][j];
    const ret = w.reduce((s, wi, i) => s + wi * mu[i], 0);
    expect(quboEnergy(m, x)).toBeCloseTo(lambda * risk - ret, 10);
  });
  it("brute-force optimum is feasible and annealing reaches it", () => {
    const m = buildSelectionQubo(mu, cov, 3, 2);
    const bf = bruteForceQubo(m);
    expect(bf.x.reduce((s, v) => s + v, 0)).toBe(3);
    const an = annealQubo(m, { seed: 9, sweeps: 300, restarts: 6 }, createRng);
    expect(an.energy).toBeCloseTo(bf.energy, 10);
  });
});
