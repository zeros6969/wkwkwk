export const WORKSPACES = [
  { slug: "probability", label: "Probability", code: "PRB", desc: "GBM paths, confidence bands, terminal distribution" },
  { slug: "liquidity", label: "Liquidity", code: "LIQ", desc: "Constant-product execution and withdrawal stress" },
  { slug: "contagion", label: "Contagion", code: "CTG", desc: "Stress propagation on a dependency graph" },
  { slug: "portfolio", label: "Portfolio", code: "PRT", desc: "Return, volatility, VaR, ES, risk contribution" },
  { slug: "optimization", label: "Optimization", code: "OPT", desc: "Mean–variance frontier and QUBO selection" },
  { slug: "market", label: "Market Intelligence", code: "MKT", desc: "Live funding, open interest, correlation, regimes" },
  { slug: "workspace", label: "Research Workspace", code: "RWS", desc: "Notes, saved configurations, import / export" },
  { slug: "settings", label: "Settings", code: "SET", desc: "Defaults, live data, local storage" },
] as const;

export type WorkspaceSlug = (typeof WORKSPACES)[number]["slug"];
