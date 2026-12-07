/**
 * Research archive. Every entry is a proposed topic or working note.
 * Nothing here is a published paper, and no authors or citations are claimed
 * beyond the standard literature each note builds on.
 */
export interface ResearchTopic {
  id: string;
  slug: string;
  title: string;
  kind: "Research topic" | "Working note";
  area: string;
  opened: string;
  abstract: string;
  questions: string[];
  method: string[];
  formula?: string;
  related: { label: string; href: string }[];
  background: string[];
}

export const RESEARCH: ResearchTopic[] = [
  {
    id: "QRV-RT-001",
    slug: "probabilistic-market-state-estimation",
    title: "Probabilistic Market State Estimation",
    kind: "Working note",
    area: "Stochastic processes",
    opened: "2026-Q4",
    abstract:
      "Markets are observed through noisy, discretely sampled prices. This topic studies how to represent the latent market state as a probability distribution rather than a point estimate, and how much of that distribution survives the step from a stylised diffusion to real, fat-tailed decentralised market data.",
    questions: [
      "How far do geometric Brownian motion quantiles drift from empirical quantiles of perpetual-futures returns at 1-, 7- and 30-day horizons?",
      "Which latent-state formulation (regime-switching, stochastic volatility, filtered GARCH) gives calibrated intervals with the fewest parameters?",
      "How should confidence bands be communicated so that users read them as distributions, not forecasts?",
    ],
    method: [
      "Baseline: the terminal's GBM engine with exact log-normal transitions.",
      "Calibration test: probability integral transform (PIT) histograms on rolling out-of-sample windows.",
      "Candidate extensions: two-state Markov regime volatility; Student-t innovations.",
    ],
    formula: "\\hat{\\pi}_t(x) = p\\left(X_t = x \\mid \\mathcal{F}_t\\right)",
    related: [
      { label: "Probability workspace", href: "/terminal/probability" },
      { label: "Probability Engine docs", href: "/docs/probability-engine" },
    ],
    background: ["Black & Scholes (1973); Merton (1973) — log-normal price dynamics.", "Hamilton (1989) — regime-switching models.", "Diebold, Gunther & Tay (1998) — density forecast evaluation."],
  },
  {
    id: "QRV-RT-002",
    slug: "liquidity-fragmentation",
    title: "Liquidity Fragmentation in Decentralized Markets",
    kind: "Research topic",
    area: "Market microstructure",
    opened: "2026-Q4",
    abstract:
      "The same asset pair is often quoted across many pools, fee tiers and venues. This topic asks how fragmentation changes effective depth and execution cost, and how quickly depth disappears when liquidity providers withdraw under stress.",
    questions: [
      "What is the execution cost of a fixed-size order routed optimally across N constant-product pools versus one pool holding the same total reserves?",
      "How does concentrated liquidity change the price-impact curve relative to the x·y = k benchmark?",
      "Can withdrawal elasticity be estimated from observable on-chain events?",
    ],
    method: [
      "Closed-form constant-product impact as benchmark (implemented in the Liquidity workspace).",
      "Optimal split across pools via equalised marginal prices.",
      "Planned: reserve snapshots from on-chain RPC once the DEX adapter exists.",
    ],
    formula: "\\Delta y = \\frac{y\\,\\Delta x (1-f)}{x + \\Delta x (1-f)}",
    related: [
      { label: "Liquidity workspace", href: "/terminal/liquidity" },
      { label: "Liquidity Intelligence docs", href: "/docs/liquidity-intelligence" },
    ],
    background: ["Angeris & Chitra (2020) — constant function market makers.", "Adams et al. (2021) — concentrated liquidity design."],
  },
  {
    id: "QRV-RT-003",
    slug: "graph-based-systemic-risk",
    title: "Graph-Based Systemic Risk Analysis",
    kind: "Working note",
    area: "Financial networks",
    opened: "2026-Q4",
    abstract:
      "Protocols hold each other's tokens as collateral, reserves and liquidity. This note uses a transparent linear propagation model on a dependency graph to explore which structural features (concentration, cycles, recovery assumptions) amplify an initial collateral shock.",
    questions: [
      "Which nodes are systemically important under the impact matrix Λ, and is that ranking stable under exposure uncertainty?",
      "How sensitive are cascade sizes to the recovery-rate assumption?",
      "What minimum data (exposures, buffers) is needed to make the model informative for real protocols?",
    ],
    method: [
      "DebtRank-style linear propagation with bounded relative losses (implemented).",
      "Sensitivity sweeps over shock size, recovery and exposure scale.",
      "Planned: exposure extraction from lending-protocol and stablecoin reserve data.",
    ],
    formula: "h_i(t+1) = \\min\\Big(1,\; h_i(t) + \\sum_j \\Lambda_{ij}\\,\\big(h_j(t) - h_j(t-1)\\big)\\Big)",
    related: [
      { label: "Contagion workspace", href: "/terminal/contagion" },
      { label: "Contagion Engine docs", href: "/docs/contagion-engine" },
    ],
    background: ["Eisenberg & Noe (2001) — clearing in financial networks.", "Battiston et al. (2012) — DebtRank.", "Bardoscia et al. (2015) — differential DebtRank."],
  },
  {
    id: "QRV-RT-004",
    slug: "quantum-inspired-capital-allocation",
    title: "Quantum-Inspired Capital Allocation",
    kind: "Research topic",
    area: "Combinatorial optimisation",
    opened: "2026-Q4",
    abstract:
      "Many allocation problems are discrete: choose k of n assets, respect lot sizes, enforce sector caps. These map naturally to quadratic unconstrained binary optimisation (QUBO), the native input of quantum annealers. This topic studies the formulation itself and benchmarks classical solvers on it; no quantum hardware is used.",
    questions: [
      "How should penalty weights be chosen so that constraint violations never win, without destroying solver conditioning?",
      "At what problem size do classical annealing heuristics stop finding the exhaustive-search optimum reliably?",
      "Which real allocation constraints are expressible as QUBO without an explosion in auxiliary variables?",
    ],
    method: [
      "Cardinality-constrained equal-weight selection as a QUBO (implemented).",
      "Classical annealing with restarts, verified against exhaustive search for n ≤ 16.",
      "Planned: tabu search and parallel tempering baselines.",
    ],
    formula: "\\min_{x\\in\\{0,1\\}^n} \; x^\\top Q\\, x",
    related: [
      { label: "Optimization workspace", href: "/terminal/optimization" },
      { label: "Portfolio Optimization docs", href: "/docs/portfolio-optimization" },
    ],
    background: ["Kirkpatrick, Gelatt & Vecchi (1983) — optimisation by annealing.", "Lucas (2014) — Ising formulations of NP problems.", "Markowitz (1952) — portfolio selection."],
  },
  {
    id: "QRV-RT-005",
    slug: "cross-market-dependency-structures",
    title: "Cross-Market Dependency Structures",
    kind: "Research topic",
    area: "Statistical inference",
    opened: "2026-Q4",
    abstract:
      "Correlations between digital assets are unstable and tend to rise in stress. This topic studies how to estimate dependence that is useful for risk — regime-conditional correlation, tail dependence — from short, noisy samples.",
    questions: [
      "How different are correlations estimated in high- versus low-volatility regimes?",
      "Does shrinkage toward a single-factor model improve out-of-sample portfolio risk estimates?",
      "When does a Gaussian dependence assumption understate joint drawdowns materially?",
    ],
    method: [
      "Rolling Pearson correlation of daily log returns from public perpetual-futures candles (implemented in Market Intelligence).",
      "Planned: Ledoit–Wolf shrinkage, regime-conditional estimates, empirical tail-dependence coefficients.",
    ],
    formula: "\\rho_{ij} = \\frac{\\operatorname{Cov}(r_i, r_j)}{\\sigma_i\\,\\sigma_j}",
    related: [
      { label: "Market Intelligence workspace", href: "/terminal/market" },
      { label: "Data sources", href: "/docs/data-sources" },
    ],
    background: ["Longin & Solnik (2001) — extreme correlation.", "Ledoit & Wolf (2004) — covariance shrinkage.", "Forbes & Rigobon (2002) — contagion and correlation."],
  },
];
