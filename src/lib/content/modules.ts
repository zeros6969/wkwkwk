export type Availability = "available" | "partial" | "planned";

export interface ModuleFeature {
  label: string;
  status: Availability;
}

export interface InfraModule {
  index: string;
  slug: string;
  title: string;
  summary: string;
  status: Availability;
  statusNote: string;
  href?: string;
  features: ModuleFeature[];
}

export const MODULES: InfraModule[] = [
  {
    index: "01",
    slug: "probability",
    title: "Probability Engine",
    summary: "Probabilistic market modeling through stochastic processes, Monte Carlo methods, and statistical distribution analysis.",
    status: "available",
    statusNote: "Operational in the terminal. Geometric Brownian motion with exact log-normal transitions.",
    href: "/terminal/probability",
    features: [
      { label: "Expected return distribution", status: "available" },
      { label: "Confidence intervals", status: "available" },
      { label: "Volatility modeling", status: "partial" },
      { label: "Downside probability", status: "available" },
      { label: "Multiple market scenarios", status: "available" },
    ],
  },
  {
    index: "02",
    slug: "liquidity",
    title: "Liquidity Intelligence",
    summary: "Quantitative analysis of liquidity depth, capital fragmentation, execution efficiency, and market sensitivity.",
    status: "available",
    statusNote: "Constant-product AMM model operational. Live pool reserves are planned.",
    href: "/terminal/liquidity",
    features: [
      { label: "Liquidity depth analysis", status: "available" },
      { label: "Price impact calculation", status: "available" },
      { label: "Capital allocation modeling", status: "planned" },
      { label: "Liquidity withdrawal scenarios", status: "available" },
      { label: "Market efficiency assessment", status: "available" },
    ],
  },
  {
    index: "03",
    slug: "contagion",
    title: "Contagion Engine",
    summary: "Graph-based infrastructure for understanding how financial stress propagates across interconnected protocols.",
    status: "available",
    statusNote: "Linear propagation model on an editable, illustrative network. Live protocol balance sheets are planned.",
    href: "/terminal/contagion",
    features: [
      { label: "Protocol dependency mapping", status: "available" },
      { label: "Cascading liquidation analysis", status: "partial" },
      { label: "Systemic exposure", status: "available" },
      { label: "Collateral concentration", status: "available" },
      { label: "Network vulnerability assessment", status: "available" },
    ],
  },
  {
    index: "04",
    slug: "optimization",
    title: "Quantum Optimization",
    summary: "Quantum-inspired classical optimization techniques for complex financial allocation problems.",
    status: "available",
    statusNote: "Runs on classical CPUs: accelerated projected gradient for mean–variance, classical annealing for QUBO selection.",
    href: "/terminal/optimization",
    features: [
      { label: "QUBO problem formulation", status: "available" },
      { label: "Combinatorial optimization", status: "available" },
      { label: "Portfolio weight optimization", status: "available" },
      { label: "Constrained capital allocation", status: "available" },
      { label: "Risk-return optimization", status: "available" },
    ],
  },
  {
    index: "05",
    slug: "market",
    title: "Market Intelligence",
    summary: "Multi-market analytical infrastructure for observing changing financial conditions.",
    status: "partial",
    statusNote: "Live Hyperliquid perpetuals data via public endpoints. Additional venues are planned.",
    href: "/terminal/market",
    features: [
      { label: "Cross-asset correlation", status: "available" },
      { label: "Volatility regimes", status: "available" },
      { label: "Market momentum", status: "available" },
      { label: "Funding rate analysis", status: "available" },
      { label: "Liquidity imbalance", status: "available" },
    ],
  },
  {
    index: "06",
    slug: "agents",
    title: "Research Agents",
    summary: "An extensible architecture for autonomous computational research agents.",
    status: "planned",
    statusNote: "Planned. The research workspace (notes, saved configurations, exports) exists today; agents do not.",
    href: "/docs/sdk-architecture",
    features: [
      { label: "Hypothesis generation", status: "planned" },
      { label: "Quantitative analysis", status: "planned" },
      { label: "Anomaly detection", status: "planned" },
      { label: "Automated research reports", status: "planned" },
      { label: "Research workflow coordination", status: "planned" },
    ],
  },
];
