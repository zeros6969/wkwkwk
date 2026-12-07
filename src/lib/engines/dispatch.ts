/** Single entry point for heavy computations, shared by the Web Worker and the main-thread fallback. */
import { runGbm, type GbmParams, type GbmResult } from "./gbm";
import { covarianceFromCorrelation } from "./linalg";
import { annealQubo, bruteForceQubo, buildSelectionQubo, optimize, type OptimizationParams, type OptimizationResult } from "./optimize";
import { analyzePortfolio, type PortfolioParams, type PortfolioResult } from "./portfolio";
import { createRng } from "./rng";

export interface QuboParams {
  mu: number[];
  sigma: number[];
  correlation: number[][];
  k: number;
  lambda: number;
  seed: number;
}

export interface QuboResult {
  Q: number[][];
  penalty: number;
  anneal: { x: number[]; energy: number; trace: number[] };
  exact: { x: number[]; energy: number; evaluated: number } | null;
}

export type PortfolioResultSerializable = Omit<PortfolioResult, "sharpe">;

export type Job =
  | { kind: "gbm"; params: GbmParams }
  | { kind: "portfolio"; params: PortfolioParams }
  | { kind: "optimize"; params: OptimizationParams }
  | { kind: "qubo"; params: QuboParams };

export type JobResult<K extends Job["kind"]> = K extends "gbm"
  ? GbmResult
  : K extends "portfolio"
    ? PortfolioResultSerializable
    : K extends "optimize"
      ? OptimizationResult
      : QuboResult;

export function runJob(job: Job): unknown {
  switch (job.kind) {
    case "gbm":
      return runGbm(job.params);
    case "portfolio": {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { sharpe, ...rest } = analyzePortfolio(job.params);
      return rest;
    }
    case "optimize":
      return optimize(job.params);
    case "qubo": {
      const { mu, sigma, correlation, k, lambda, seed } = job.params;
      const cov = covarianceFromCorrelation(sigma, correlation);
      const model = buildSelectionQubo(mu, cov, k, lambda);
      return {
        Q: model.Q,
        penalty: model.penalty,
        anneal: annealQubo(model, { seed, sweeps: 400, restarts: 10 }, createRng),
        exact: mu.length <= 16 ? bruteForceQubo(model) : null,
      } satisfies QuboResult;
    }
  }
}
