/**
 * Classical portfolio optimisation.
 *
 * Continuous problem (long-only mean–variance with box constraints):
 *   minimise   ½ wᵀΣw − γ μᵀw
 *   subject to Σ w_i = 1,  lo_i ≤ w_i ≤ hi_i
 * γ ≥ 0 is the return appetite (γ = 0 → global minimum variance). Solved with
 * FISTA (accelerated projected gradient). Projection onto the capped simplex
 * is exact, via bisection on the Lagrange multiplier of the budget constraint.
 * Sweeping γ traces the efficient frontier; the tangency (max-Sharpe)
 * portfolio is located on it by golden-section search.
 */
import { dot, matVec, maxEigenvalue, type Matrix, type Vector } from "./linalg";

export interface Bounds {
  lo: Vector;
  hi: Vector;
}

export function boundsFeasible(b: Bounds): string | null {
  const n = b.lo.length;
  for (let i = 0; i < n; i++) {
    if (b.lo[i] < 0) return "Lower bounds must be ≥ 0 (long-only).";
    if (b.hi[i] > 1) return "Upper bounds must be ≤ 100 %.";
    if (b.lo[i] > b.hi[i]) return `Asset ${i + 1}: minimum weight exceeds maximum weight.`;
  }
  const slo = b.lo.reduce((s, x) => s + x, 0);
  const shi = b.hi.reduce((s, x) => s + x, 0);
  if (slo > 1 + 1e-12) return "Sum of minimum weights exceeds 100 %. Constraints are infeasible.";
  if (shi < 1 - 1e-12) return "Sum of maximum weights is below 100 %. Constraints are infeasible.";
  return null;
}

/** Euclidean projection onto { w : Σw = 1, lo ≤ w ≤ hi }. */
export function projectCappedSimplex(v: Vector, b: Bounds): Vector {
  const n = v.length;
  const clip = (tau: number) => v.map((x, i) => Math.min(b.hi[i], Math.max(b.lo[i], x - tau)));
  const total = (tau: number) => clip(tau).reduce((s, x) => s + x, 0);
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i++) {
    lo = Math.min(lo, v[i] - b.hi[i]);
    hi = Math.max(hi, v[i] - b.lo[i]);
  }
  // total(lo) = Σhi ≥ 1, total(hi) = Σlo ≤ 1; total is non-increasing in τ.
  for (let k = 0; k < 200; k++) {
    const mid = 0.5 * (lo + hi);
    if (total(mid) > 1) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-15) break;
  }
  return clip(0.5 * (lo + hi));
}

export interface SolveOptions {
  maxIter?: number;
  tol?: number;
  start?: Vector;
}

export function solveMeanVariance(mu: Vector, cov: Matrix, gamma: number, b: Bounds, opts: SolveOptions = {}): { w: Vector; iterations: number } {
  const n = mu.length;
  const maxIter = opts.maxIter ?? 20000;
  const tol = opts.tol ?? 1e-12;
  const L = Math.max(maxEigenvalue(cov), 1e-12);
  const step = 1 / L;
  let x = projectCappedSimplex(opts.start ?? new Array<number>(n).fill(1 / n), b);
  let y = x.slice();
  let t = 1;
  let it = 0;
  for (; it < maxIter; it++) {
    const g = matVec(cov, y).map((v, i) => v - gamma * mu[i]);
    const xn = projectCappedSimplex(y.map((v, i) => v - step * g[i]), b);
    const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    const coef = (t - 1) / tn;
    let diff = 0;
    for (let i = 0; i < n; i++) diff = Math.max(diff, Math.abs(xn[i] - x[i]));
    y = xn.map((v, i) => v + coef * (v - x[i]));
    x = xn;
    t = tn;
    if (diff < tol && it > 5) break;
  }
  return { w: x, iterations: it };
}

export interface PortfolioPoint {
  w: Vector;
  ret: number;
  vol: number;
  sharpe: number;
  gamma: number;
}

function point(w: Vector, mu: Vector, cov: Matrix, rf: number, gamma: number): PortfolioPoint {
  const ret = dot(w, mu);
  const vol = Math.sqrt(Math.max(0, dot(w, matVec(cov, w))));
  return { w, ret, vol, sharpe: vol > 0 ? (ret - rf) / vol : NaN, gamma };
}

/** Largest achievable expected return under the box/budget constraints (greedy LP). */
export function maxReturn(mu: Vector, b: Bounds): number {
  const w = b.lo.slice();
  let rem = 1 - w.reduce((s, x) => s + x, 0);
  const order = mu.map((m, i) => [m, i] as const).sort((a, c) => c[0] - a[0]);
  for (const [, i] of order) {
    const add = Math.min(rem, b.hi[i] - w[i]);
    w[i] += add;
    rem -= add;
  }
  return dot(w, mu);
}

export interface OptimizationParams {
  mu: Vector;
  cov: Matrix;
  bounds: Bounds;
  riskFree: number;
  objective: "minVariance" | "maxSharpe" | "targetReturn" | "utility";
  targetReturn?: number;
  /** Risk aversion λ for the utility objective: max μᵀw − (λ/2) wᵀΣw. */
  riskAversion?: number;
  frontierPoints?: number;
}

export interface OptimizationResult {
  optimal: PortfolioPoint;
  minVariance: PortfolioPoint;
  maxSharpe: PortfolioPoint;
  frontier: PortfolioPoint[];
  maxFeasibleReturn: number;
  note?: string;
}

export class OptimizationError extends Error {}

export function optimize(p: OptimizationParams): OptimizationResult {
  const feas = boundsFeasible(p.bounds);
  if (feas) throw new OptimizationError(feas);
  const { mu, cov, bounds, riskFree } = p;
  const solve = (g: number, start?: Vector) => point(solveMeanVariance(mu, cov, g, bounds, { start }).w, mu, cov, riskFree, g);

  const mv = solve(0);
  const rMax = maxReturn(mu, bounds);

  // γ scale: where the return term dominates the risk term.
  const muSpread = Math.max(...mu) - Math.min(...mu);
  const lmax = maxEigenvalue(cov);
  const gMax = muSpread > 0 ? (50 * lmax) / muSpread : 1;
  const nPts = p.frontierPoints ?? 40;
  const frontier: PortfolioPoint[] = [mv];
  let start = mv.w;
  for (let k = 1; k < nPts; k++) {
    const g = gMax * Math.pow(k / (nPts - 1), 2.5);
    const pt = solve(g, start);
    start = pt.w;
    frontier.push(pt);
  }

  // Tangency portfolio: coarse scan, then golden section on γ.
  let best = frontier.reduce((a, c) => (c.sharpe > a.sharpe ? c : a), frontier[0]);
  const bi = frontier.indexOf(best);
  let a = frontier[Math.max(0, bi - 1)].gamma;
  let c = frontier[Math.min(frontier.length - 1, bi + 1)].gamma;
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 40 && c - a > 1e-10; k++) {
    const x1 = c - phi * (c - a);
    const x2 = a + phi * (c - a);
    const p1 = solve(x1, best.w);
    const p2 = solve(x2, best.w);
    if (p1.sharpe > p2.sharpe) c = x2;
    else a = x1;
    const cand = p1.sharpe > p2.sharpe ? p1 : p2;
    if (cand.sharpe > best.sharpe) best = cand;
  }

  let optimal: PortfolioPoint;
  let note: string | undefined;
  switch (p.objective) {
    case "minVariance":
      optimal = mv;
      break;
    case "maxSharpe":
      optimal = best;
      if (!(best.sharpe > 0)) note = "No portfolio has a positive excess return over the risk-free rate; the tangency point is not meaningful.";
      break;
    case "utility": {
      const lambda = Math.max(p.riskAversion ?? 3, 1e-6);
      optimal = solve(1 / lambda);
      break;
    }
    case "targetReturn": {
      const target = p.targetReturn ?? mv.ret;
      if (target > rMax + 1e-9) throw new OptimizationError(`Target return ${(target * 100).toFixed(2)} % exceeds the maximum feasible return ${(rMax * 100).toFixed(2)} % under these constraints.`);
      if (target <= mv.ret) {
        optimal = mv;
        note = "Target is at or below the minimum-variance portfolio's return; the minimum-variance portfolio is returned.";
        break;
      }
      let lo = 0;
      let hi = gMax;
      while (solve(hi).ret < target - 1e-9 && hi < gMax * 1e6) hi *= 4;
      let cur = mv;
      for (let k = 0; k < 80; k++) {
        const mid = 0.5 * (lo + hi);
        cur = solve(mid, cur.w);
        if (cur.ret < target) lo = mid;
        else hi = mid;
        if (Math.abs(cur.ret - target) < 1e-8) break;
      }
      optimal = solve(hi, cur.w);
      break;
    }
  }
  return { optimal, minVariance: mv, maxSharpe: best, frontier, maxFeasibleReturn: rMax, note };
}

/* ───────────────────────── QUBO: cardinality-constrained selection ───────────────────────── */

export interface QuboModel {
  Q: Matrix;
  constant: number;
  k: number;
  penalty: number;
}

/**
 * Select exactly k of n assets, equally weighted, minimising
 *   f(x) = λ/k² · xᵀΣx − 1/k · μᵀx + P (Σx − k)²,  x ∈ {0,1}ⁿ
 * written as an upper-triangular-free symmetric QUBO  E(x) = xᵀQx + const.
 */
export function buildSelectionQubo(mu: Vector, cov: Matrix, k: number, lambda: number, penalty?: number): QuboModel {
  const n = mu.length;
  const P = penalty ?? 2 * (Math.max(...mu.map(Math.abs)) + lambda * Math.max(...cov.map((r) => Math.max(...r.map(Math.abs))))) + 1;
  const Q: Matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) Q[i][i] = (lambda * cov[i][i]) / (k * k) - mu[i] / k + P * (1 - 2 * k);
      else Q[i][j] = (lambda * cov[i][j]) / (k * k) + P;
    }
  }
  return { Q, constant: P * k * k, k, penalty: P };
}

export function quboEnergy(m: QuboModel, x: ArrayLike<number>): number {
  let e = m.constant;
  const n = m.Q.length;
  for (let i = 0; i < n; i++) {
    if (!x[i]) continue;
    for (let j = 0; j < n; j++) if (x[j]) e += m.Q[i][j];
  }
  return e;
}

export function bruteForceQubo(m: QuboModel): { x: number[]; energy: number; evaluated: number } {
  const n = m.Q.length;
  if (n > 20) throw new OptimizationError("Exhaustive search is limited to 20 variables.");
  let best = Infinity;
  let bx: number[] = [];
  const x = new Array<number>(n).fill(0);
  const total = 1 << n;
  for (let mask = 0; mask < total; mask++) {
    for (let i = 0; i < n; i++) x[i] = (mask >> i) & 1;
    const e = quboEnergy(m, x);
    if (e < best) {
      best = e;
      bx = x.slice();
    }
  }
  return { x: bx, energy: best, evaluated: total };
}

/**
 * Classical annealing heuristic over single-bit flips with a geometric
 * temperature schedule and independent restarts (Kirkpatrick et al., 1983).
 * This is the classical analogue of the quantum annealing workflow: the same
 * QUBO could be submitted to quantum hardware, but here it runs on a CPU.
 */
export function annealQubo(m: QuboModel, opts: { seed: number; sweeps?: number; restarts?: number; t0?: number; t1?: number }, rngFactory: (s: number) => { next(): number }): { x: number[]; energy: number; trace: number[] } {
  const n = m.Q.length;
  const sweeps = opts.sweeps ?? 400;
  const restarts = opts.restarts ?? 8;
  const scale = Math.max(1e-9, ...m.Q.map((r) => Math.max(...r.map(Math.abs))));
  const t0 = opts.t0 ?? scale * 2;
  const t1 = opts.t1 ?? scale * 1e-3;
  const rng = rngFactory(opts.seed);
  let bestX: number[] = [];
  let bestE = Infinity;
  const trace: number[] = [];
  for (let r = 0; r < restarts; r++) {
    const x: number[] = Array.from({ length: n }, () => (rng.next() < m.k / n ? 1 : 0));
    let e = quboEnergy(m, x);
    for (let s = 0; s < sweeps; s++) {
      const T = t0 * Math.pow(t1 / t0, s / Math.max(1, sweeps - 1));
      for (let i = 0; i < n; i++) {
        // ΔE for flipping bit i: (1 − 2x_i)(Q_ii + Σ_{j≠i} (Q_ij + Q_ji) x_j)
        let field = m.Q[i][i];
        for (let j = 0; j < n; j++) if (j !== i && x[j]) field += m.Q[i][j] + m.Q[j][i];
        const dE = (1 - 2 * x[i]) * field;
        if (dE <= 0 || rng.next() < Math.exp(-dE / T)) {
          x[i] = 1 - x[i];
          e += dE;
        }
      }
      if (r === 0) trace.push(e);
      if (e < bestE) {
        bestE = e;
        bestX = x.slice();
      }
    }
  }
  return { x: bestX, energy: quboEnergy(m, bestX), trace };
}
