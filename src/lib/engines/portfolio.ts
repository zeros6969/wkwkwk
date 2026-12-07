/**
 * Portfolio risk analytics under a multivariate normal return model.
 *
 *   μ_p = wᵀμ,  σ_p = √(wᵀΣw),  Σ = D·R·D
 *   VaR_α(h)  = −(μ_p h − z_α σ_p √h)
 *   ES_α(h)   = −(μ_p h − σ_p √h · φ(z_α)/(1 − α))
 *   RC_i      = w_i (Σw)_i / σ_p            (Euler risk contribution, Σ RC_i = σ_p)
 *   DR        = Σ w_i σ_i / σ_p             (diversification ratio)
 *   ENB       = 1 / Σ w_i²                  (effective number of holdings)
 */
import { cholesky, covarianceFromCorrelation, dot, isSymmetric, matVec, type Matrix } from "./linalg";
import { createRng } from "./rng";
import { normInv, normPdf, quantileSorted } from "./stats";

export interface AssetSpec {
  name: string;
  weight: number;
  mu: number;
  sigma: number;
}

export interface PortfolioParams {
  assets: AssetSpec[];
  correlation: Matrix;
  /** Confidence level for VaR / ES, e.g. 0.95. */
  confidence: number;
  /** Horizon in years (e.g. 1/252 for one trading day). */
  horizon: number;
  /** Monte Carlo cross-check settings. */
  mcPaths: number;
  seed: number;
}

export interface PortfolioResult {
  expectedReturn: number;
  volatility: number;
  sharpe: (rf: number) => number;
  varParametric: number;
  esParametric: number;
  varMonteCarlo: number;
  esMonteCarlo: number;
  diversificationRatio: number;
  effectiveHoldings: number;
  weightedAvgVol: number;
  riskContribution: { name: string; absolute: number; percent: number; marginal: number }[];
  covariance: Matrix;
  weightSum: number;
}

export class PortfolioInputError extends Error {}

export function validateCorrelation(corr: Matrix): string | null {
  const n = corr.length;
  for (let i = 0; i < n; i++) {
    if (corr[i].length !== n) return "Correlation matrix must be square.";
    if (Math.abs(corr[i][i] - 1) > 1e-9) return "Correlation matrix diagonal must equal 1.";
    for (let j = 0; j < n; j++) if (corr[i][j] < -1 || corr[i][j] > 1) return "Correlations must lie in [−1, 1].";
  }
  if (!isSymmetric(corr)) return "Correlation matrix must be symmetric.";
  if (!cholesky(corr)) return "Correlation matrix is not positive definite. Reduce extreme or inconsistent correlations.";
  return null;
}

export function analyzePortfolio(p: PortfolioParams): PortfolioResult {
  const err = validateCorrelation(p.correlation);
  if (err) throw new PortfolioInputError(err);
  const w = p.assets.map((a) => a.weight);
  const mu = p.assets.map((a) => a.mu);
  const sig = p.assets.map((a) => a.sigma);
  const cov = covarianceFromCorrelation(sig, p.correlation);
  const sw = matVec(cov, w);
  const variance = dot(w, sw);
  const vol = Math.sqrt(Math.max(variance, 0));
  const er = dot(w, mu);
  const z = normInv(p.confidence);
  const h = p.horizon;
  const mh = er * h;
  const sh = vol * Math.sqrt(h);
  const varP = -(mh - z * sh);
  const esP = -(mh - (sh * normPdf(z)) / (1 - p.confidence));

  // Monte Carlo cross-check with correlated normal draws.
  const L = cholesky(cov) as Matrix;
  const rng = createRng(p.seed);
  const n = w.length;
  const rets = new Float64Array(p.mcPaths);
  const zv = new Array<number>(n);
  const sqh = Math.sqrt(h);
  for (let k = 0; k < p.mcPaths; k++) {
    for (let i = 0; i < n; i++) zv[i] = rng.normal();
    let r = 0;
    for (let i = 0; i < n; i++) {
      let x = 0;
      for (let j = 0; j <= i; j++) x += L[i][j] * zv[j];
      r += w[i] * (mu[i] * h + x * sqh);
    }
    rets[k] = r;
  }
  rets.sort();
  const q = quantileSorted(rets, 1 - p.confidence);
  let tail = 0;
  let tn = 0;
  for (let k = 0; k < rets.length && rets[k] <= q; k++) {
    tail += rets[k];
    tn++;
  }
  const weightedAvgVol = dot(w.map(Math.abs), sig);
  const sumSq = dot(w, w);
  return {
    expectedReturn: er,
    volatility: vol,
    sharpe: (rf: number) => (vol > 0 ? (er - rf) / vol : NaN),
    varParametric: varP,
    esParametric: esP,
    varMonteCarlo: -q,
    esMonteCarlo: tn ? -(tail / tn) : -q,
    diversificationRatio: vol > 0 ? weightedAvgVol / vol : NaN,
    effectiveHoldings: sumSq > 0 ? 1 / sumSq : NaN,
    weightedAvgVol,
    riskContribution: p.assets.map((a, i) => {
      const marginal = vol > 0 ? sw[i] / vol : 0;
      const absolute = w[i] * marginal;
      return { name: a.name, absolute, percent: vol > 0 ? absolute / vol : 0, marginal };
    }),
    covariance: cov,
    weightSum: w.reduce((s, x) => s + x, 0),
  };
}

/** Illustrative assumptions for a 4-asset digital-asset portfolio. Not market estimates. */
export const ILLUSTRATIVE_PORTFOLIO: { assets: AssetSpec[]; correlation: Matrix } = {
  assets: [
    { name: "Asset A · large-cap", weight: 0.4, mu: 0.12, sigma: 0.55 },
    { name: "Asset B · smart-contract L1", weight: 0.3, mu: 0.15, sigma: 0.7 },
    { name: "Asset C · high-beta L1", weight: 0.15, mu: 0.2, sigma: 0.9 },
    { name: "Asset D · stable yield", weight: 0.15, mu: 0.05, sigma: 0.03 },
  ],
  correlation: [
    [1, 0.8, 0.7, 0.05],
    [0.8, 1, 0.75, 0.05],
    [0.7, 0.75, 1, 0.05],
    [0.05, 0.05, 0.05, 1],
  ],
};
