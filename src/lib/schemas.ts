/** Input validation for every terminal workspace (Zod). */
import { z } from "zod";

const num = (label: string) => z.number({ error: `${label} must be a number.` }).refine(Number.isFinite, `${label} must be finite.`);

export const seedSchema = num("Seed").int("Seed must be an integer.").min(0, "Seed must be ≥ 0.").max(4294967295, "Seed must fit in 32 bits.");

export const probabilitySchema = z.object({
  s0: num("Initial price").gt(0, "Initial price must be positive.").max(1e12, "Initial price is too large."),
  mu: num("Expected return").min(-1, "Expected return must be ≥ −100 %.").max(5, "Expected return must be ≤ 500 %."),
  sigma: num("Volatility").min(0, "Volatility must be ≥ 0.").max(5, "Volatility must be ≤ 500 %."),
  horizon: num("Horizon").gt(0, "Horizon must be positive.").max(10, "Horizon must be ≤ 10 years."),
  paths: num("Paths").int("Paths must be an integer.").min(100, "Use at least 100 paths.").max(50_000, "Use at most 50,000 paths."),
  steps: num("Steps").int().min(4, "Use at least 4 steps.").max(365, "Use at most 365 steps."),
  confidence: num("Confidence").min(0.5, "Confidence must be ≥ 50 %.").max(0.99, "Confidence must be ≤ 99 %."),
  seed: seedSchema,
});
export type ProbabilityInput = z.infer<typeof probabilitySchema>;

export const liquiditySchema = z.object({
  reserveBase: num("Base reserve").gt(0, "Base reserve must be positive.").max(1e15),
  reserveQuote: num("Quote reserve").gt(0, "Quote reserve must be positive.").max(1e15),
  tradeSize: num("Trade size").gt(0, "Trade size must be positive.").max(1e15),
  fee: num("Fee").min(0, "Fee must be ≥ 0.").max(0.1, "Fee must be ≤ 10 %."),
  withdrawal: num("Withdrawal").min(0, "Withdrawal must be ≥ 0 %.").max(0.99, "Withdrawal must be ≤ 99 %."),
  direction: z.enum(["sellBase", "buyBase"]),
});
export type LiquidityInput = z.infer<typeof liquiditySchema>;

export const contagionNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(60),
  kind: z.string().max(30),
  capital: num("Capital").gt(0, "Capital buffer must be positive."),
  collateral: num("Collateral").min(0, "Collateral must be ≥ 0."),
  x: num("x").min(0).max(1),
  y: num("y").min(0).max(1),
});
export const contagionSchema = z.object({
  nodes: z.array(contagionNodeSchema).min(2, "At least two nodes are required.").max(20),
  edges: z.array(z.object({ from: z.string(), to: z.string(), exposure: num("Exposure").min(0, "Exposures must be ≥ 0.") })),
  shock: num("Shock").min(0).max(1, "Shock must be ≤ 100 %."),
  recovery: num("Recovery").min(0).max(1),
  exposureScale: num("Exposure scale").min(0).max(5),
});
export type ContagionInput = z.infer<typeof contagionSchema>;

export const assetSchema = z.object({
  name: z.string().trim().min(1, "Asset name is required.").max(40),
  weight: num("Weight").min(-1).max(2),
  mu: num("Expected return").min(-1).max(5),
  sigma: num("Volatility").gt(0, "Volatility must be positive.").max(5),
});
export const portfolioSchema = z
  .object({
    assets: z.array(assetSchema).min(1, "Add at least one asset.").max(10, "At most 10 assets."),
    correlation: z.array(z.array(num("Correlation").min(-1, "Correlations must be ≥ −1.").max(1, "Correlations must be ≤ 1."))),
    confidence: num("Confidence").min(0.8, "Confidence must be ≥ 80 %.").max(0.999, "Confidence must be ≤ 99.9 %."),
    horizonDays: num("Horizon").int().min(1).max(365 * 3),
    mcPaths: num("MC paths").int().min(1000).max(200_000),
    seed: seedSchema,
  })
  .refine((v) => v.correlation.length === v.assets.length && v.correlation.every((r) => r.length === v.assets.length), "Correlation matrix size must match the number of assets.")
  .refine((v) => Math.abs(v.assets.reduce((s, a) => s + a.weight, 0) - 1) < 1e-6, "Weights must sum to 100 %.");
export type PortfolioInput = z.infer<typeof portfolioSchema>;

export const optimizationSchema = z.object({
  objective: z.enum(["minVariance", "maxSharpe", "targetReturn", "utility"]),
  riskFree: num("Risk-free rate").min(-0.1).max(0.5),
  targetReturn: num("Target return").min(-1).max(5),
  riskAversion: num("Risk aversion").gt(0, "Risk aversion must be positive.").max(100),
  lo: z.array(num("Minimum weight").min(0, "Minimum weight must be ≥ 0 %.").max(1)),
  hi: z.array(num("Maximum weight").min(0).max(1, "Maximum weight must be ≤ 100 %.")),
  quboK: num("Cardinality").int().min(1),
  quboLambda: num("QUBO risk weight").min(0).max(100),
  seed: seedSchema,
});
export type OptimizationInput = z.infer<typeof optimizationSchema>;

/** First human-readable error message from a Zod failure. */
export function firstError(e: z.ZodError): string {
  const issue = e.issues[0];
  return issue ? issue.message : "Invalid input.";
}

export function allErrors(e: z.ZodError): string[] {
  return e.issues.map((i) => i.message);
}
