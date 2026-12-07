/**
 * Probability Engine — geometric Brownian motion.
 *
 *   dS_t = μ S_t dt + σ S_t dW_t
 *
 * Paths are generated with the exact log-normal transition
 *   S_{t+Δt} = S_t · exp((μ − σ²/2)Δt + σ√Δt · Z),  Z ~ N(0,1)
 * so the terminal distribution carries no discretisation bias regardless of
 * the number of time steps.
 */
import { createRng } from "./rng";
import { histogram, mean, normCdf, normInv as invZ, quantileSorted, stdev, type HistogramBin } from "./stats";

export interface GbmParams {
  /** Initial asset price S₀ (> 0). */
  s0: number;
  /** Expected annual return μ (decimal, e.g. 0.08). */
  mu: number;
  /** Annual volatility σ (decimal, e.g. 0.6). */
  sigma: number;
  /** Horizon T in years. */
  horizon: number;
  /** Number of Monte Carlo paths. */
  paths: number;
  /** Number of time steps on the grid. */
  steps: number;
  /** PRNG seed for reproducibility. */
  seed: number;
  /** Number of individual trajectories retained for display. */
  samplePaths?: number;
  /** Confidence level for the central band, e.g. 0.9. */
  confidence?: number;
}

export interface GbmBandPoint {
  t: number;
  p05: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  lo: number;
  hi: number;
}

export interface GbmResult {
  params: Required<GbmParams>;
  times: number[];
  bands: GbmBandPoint[];
  samples: number[][];
  histogram: HistogramBin[];
  terminal: {
    mean: number;
    median: number;
    stdev: number;
    min: number;
    max: number;
    ciLow: number;
    ciHigh: number;
    probBelowStart: number;
    /** Probability of losing more than 20 % of S₀ by the horizon. */
    probDrawdown20: number;
    /** Value-at-Risk of the terminal return at 95 % (positive number = loss). */
    var95: number;
    /** Expected shortfall of the terminal return at 95 %. */
    es95: number;
  };
  analytic: {
    mean: number;
    median: number;
    stdev: number;
    probBelowStart: number;
    ciLow: number;
    ciHigh: number;
  };
  /** Monte Carlo standard error of the sample mean. */
  standardError: number;
  elapsedMs: number;
}

export function analyticLogNormal(s0: number, mu: number, sigma: number, t: number, confidence = 0.9) {
  const m = Math.log(s0) + (mu - 0.5 * sigma * sigma) * t;
  const s = sigma * Math.sqrt(t);
  const z = invZ((1 + confidence) / 2);
  return {
    mean: s0 * Math.exp(mu * t),
    median: Math.exp(m),
    stdev: s0 * Math.exp(mu * t) * Math.sqrt(Math.max(0, Math.exp(s * s) - 1)),
    probBelowStart: s === 0 ? (m < Math.log(s0) ? 1 : 0) : normCdf((Math.log(s0) - m) / s),
    ciLow: Math.exp(m - z * s),
    ciHigh: Math.exp(m + z * s),
  };
}

export function runGbm(input: GbmParams): GbmResult {
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const params: Required<GbmParams> = {
    samplePaths: 60,
    confidence: 0.9,
    ...input,
  };
  const { s0, mu, sigma, horizon, paths, steps, seed, samplePaths, confidence } = params;
  const rng = createRng(seed);
  const dt = horizon / steps;
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const vol = sigma * Math.sqrt(dt);
  const loQ = (1 - confidence) / 2;
  const hiQ = 1 - loQ;

  const current = new Float64Array(paths).fill(s0);
  const scratch = new Float64Array(paths);
  const keep = Math.min(samplePaths, paths);
  const samples: number[][] = Array.from({ length: keep }, () => [s0]);
  const times: number[] = [0];
  const bands: GbmBandPoint[] = [{ t: 0, p05: s0, p25: s0, p50: s0, p75: s0, p95: s0, lo: s0, hi: s0 }];

  for (let k = 1; k <= steps; k++) {
    for (let i = 0; i < paths; i++) {
      current[i] = current[i] * Math.exp(drift + vol * rng.normal());
    }
    for (let i = 0; i < keep; i++) samples[i].push(current[i]);
    scratch.set(current);
    scratch.sort();
    const t = k * dt;
    times.push(t);
    bands.push({
      t,
      p05: quantileSorted(scratch, 0.05),
      p25: quantileSorted(scratch, 0.25),
      p50: quantileSorted(scratch, 0.5),
      p75: quantileSorted(scratch, 0.75),
      p95: quantileSorted(scratch, 0.95),
      lo: quantileSorted(scratch, loQ),
      hi: quantileSorted(scratch, hiQ),
    });
  }

  // scratch now holds sorted terminal prices
  const terminal = scratch;
  let below = 0;
  let dd20 = 0;
  for (let i = 0; i < paths; i++) {
    if (terminal[i] < s0) below++;
    if (terminal[i] < 0.8 * s0) dd20++;
  }
  // Terminal simple returns, sorted ascending because terminal is sorted.
  const q05 = quantileSorted(terminal, 0.05);
  const var95 = -(q05 / s0 - 1);
  let tailSum = 0;
  let tailN = 0;
  for (let i = 0; i < paths && terminal[i] <= q05; i++) {
    tailSum += terminal[i] / s0 - 1;
    tailN++;
  }
  const es95 = tailN ? -(tailSum / tailN) : var95;

  // Histogram trimmed at the 0.5 % / 99.5 % quantiles so fat right tails do not flatten the view.
  const hist = histogram(terminal, 48, quantileSorted(terminal, 0.005), quantileSorted(terminal, 0.995));
  const sd = stdev(terminal);
  const ended = typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    params,
    times,
    bands,
    samples,
    histogram: hist,
    terminal: {
      mean: mean(terminal),
      median: quantileSorted(terminal, 0.5),
      stdev: sd,
      min: terminal[0],
      max: terminal[paths - 1],
      ciLow: quantileSorted(terminal, loQ),
      ciHigh: quantileSorted(terminal, hiQ),
      probBelowStart: below / paths,
      probDrawdown20: dd20 / paths,
      var95,
      es95,
    },
    analytic: analyticLogNormal(s0, mu, sigma, horizon, confidence),
    standardError: sd / Math.sqrt(paths),
    elapsedMs: ended - started,
  };
}
