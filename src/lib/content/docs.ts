/**
 * Documentation content. Inline syntax inside text: `code` and $tex$.
 */
export type DocBlock =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "math"; tex: string; caption?: string }
  | { t: "code"; lang: string; code: string; title?: string }
  | { t: "list"; items: string[]; ordered?: boolean }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "note"; text: string; tone?: "info" | "warn" };

export interface DocSection {
  slug: string;
  title: string;
  group: "Overview" | "Engines" | "Reference" | "Integration";
  summary: string;
  blocks: DocBlock[];
}

export const DOCS: DocSection[] = [
  {
    slug: "introduction",
    title: "Introduction",
    group: "Overview",
    summary: "What Qorvant is, what runs today, and how to read the rest of this documentation.",
    blocks: [
      {
        t: "p",
        text: "Qorvant is computational research infrastructure for decentralised financial markets. It applies probabilistic modelling, graph-based analysis and quantum-inspired optimisation formulations to questions of uncertainty, liquidity and systemic risk.",
      },
      {
        t: "p",
        text: "The current release is a research preview. It consists of a public website, a browser-based research terminal with five operational computational engines, a live market-data adapter for Hyperliquid's public API, and this documentation.",
      },
      {
        t: "note",
        tone: "info",
        text: "All computation runs on classical hardware. “Quantum-inspired” refers to the QUBO problem formulation used in the optimisation module, which is the native input format of quantum annealers. Qorvant does not use quantum computers.",
      },
      { t: "h", text: "What is operational" },
      {
        t: "table",
        head: ["Module", "Status", "Where"],
        rows: [
          ["Probability Engine", "Operational", "`/terminal/probability`"],
          ["Liquidity Intelligence", "Operational (model); live pool data planned", "`/terminal/liquidity`"],
          ["Contagion Engine", "Operational on an illustrative network", "`/terminal/contagion`"],
          ["Portfolio analytics", "Operational", "`/terminal/portfolio`"],
          ["Optimisation (mean–variance, QUBO)", "Operational", "`/terminal/optimization`"],
          ["Market Intelligence", "Partial — Hyperliquid only", "`/terminal/market`"],
          ["Research Agents", "Planned", "—"],
        ],
      },
      { t: "h", text: "Design principles" },
      {
        t: "list",
        items: [
          "Every number is computed from stated inputs. Nothing is hard-coded to look plausible.",
          "Randomness is seeded. A configuration plus a seed reproduces a result exactly.",
          "Illustrative datasets are labelled as such wherever they appear.",
          "When live data is unavailable the interface says so; it never substitutes numbers.",
        ],
      },
    ],
  },
  {
    slug: "system-architecture",
    title: "System architecture",
    group: "Overview",
    summary: "Layers, folders and how a computation flows from input to chart.",
    blocks: [
      { t: "p", text: "Qorvant is a single Next.js application. Computational engines are pure TypeScript modules with no framework dependencies, so the same code runs in the browser, in a Web Worker, on the server, and in the test suite." },
      {
        t: "code",
        lang: "text",
        title: "Data flow",
        code: "Market Data ─▶ Normalization ─▶ Computational Engines ─▶ Intelligence Layer ─▶ Terminal / API / SDK\n(adapters)     (Zod schemas,      (src/lib/engines)        (metrics, regimes)     (src/app)\n               units, timestamps)",
      },
      { t: "h", text: "Repository layout" },
      {
        t: "code",
        lang: "text",
        code: "src/\n  app/                 routes (site, terminal, docs, api)\n    api/market/*       server-side market data proxy\n  components/          shared UI and visualisations\n  lib/\n    engines/           rng, stats, linalg, gbm, amm, contagion, portfolio, optimize\n    market/            adapters, cache, rate limiting, response envelopes\n    schemas.ts         Zod input validation\n    storage.ts         saved configurations (localStorage)\n  workers/             Web Worker entry for heavy computations\ntests/                 Vitest numerical verification",
      },
      { t: "h", text: "Execution model" },
      {
        t: "list",
        items: [
          "Inputs are validated with Zod before any computation.",
          "Heavy workloads (Monte Carlo, frontier sweeps, annealing) run in a Web Worker so the interface stays responsive. If workers are unavailable the same function runs on the main thread.",
          "Market data is fetched only through server routes, which hold any credentials, cache responses and rate-limit clients.",
        ],
      },
    ],
  },
  {
    slug: "computational-methodology",
    title: "Computational methodology",
    group: "Overview",
    summary: "Random number generation, Monte Carlo estimation, numerical linear algebra and verification.",
    blocks: [
      { t: "h", text: "Pseudo-random numbers" },
      { t: "p", text: "Uniform deviates come from mulberry32, a 32-bit generator with a single word of state. Normal deviates use the Marsaglia polar method. Both are deterministic given the seed. The generator is suitable for research workloads, not for cryptography." },
      { t: "h", text: "Monte Carlo estimation" },
      { t: "math", tex: "\\hat{\\mu}_N = \\frac{1}{N}\\sum_{i=1}^N X_i, \\qquad \\operatorname{SE}(\\hat{\\mu}_N) = \\frac{\\hat{\\sigma}}{\\sqrt{N}}" },
      { t: "p", text: "Standard errors are reported next to Monte Carlo means. Where a closed form exists (log-normal moments, parametric VaR) it is shown alongside the estimate as a cross-check." },
      { t: "h", text: "Quantiles" },
      { t: "p", text: "Quantiles use linear interpolation between order statistics (Hyndman–Fan type 7), matching the default in R and NumPy." },
      { t: "h", text: "Linear algebra" },
      { t: "p", text: "Covariance matrices are built as $\\Sigma = D R D$. Positive-definiteness is checked by Cholesky factorisation; a failed factorisation is reported as an input error rather than silently repaired. The Cholesky factor also generates correlated normal draws: $x = L z$." },
      { t: "h", text: "Verification" },
      { t: "p", text: "The `tests/` directory contains numerical tests that compare engine output with closed-form results: GBM moments and downside probability, constant-product invariants, two-asset minimum-variance weights, the unconstrained tangency portfolio, linear contagion chains and geometric series in cycles, and QUBO annealing against exhaustive search." },
      { t: "code", lang: "bash", code: "npm test" },
    ],
  },
  {
    slug: "probability-engine",
    title: "Probability Engine",
    group: "Engines",
    summary: "Geometric Brownian motion paths, confidence bands, terminal distribution and downside measures.",
    blocks: [
      { t: "p", text: "The Probability Engine models a single asset price as geometric Brownian motion." },
      { t: "math", tex: "dS_t = \\mu S_t\\,dt + \\sigma S_t\\,dW_t" },
      { t: "p", text: "Paths are generated with the exact transition density, so the terminal distribution is unbiased for any number of time steps:" },
      { t: "math", tex: "S_{t+\\Delta t} = S_t \\exp\\!\\Big( (\\mu - \\tfrac{1}{2}\\sigma^2)\\Delta t + \\sigma\\sqrt{\\Delta t}\\,Z \\Big), \\quad Z \\sim \\mathcal{N}(0,1)" },
      { t: "h", text: "Outputs" },
      {
        t: "table",
        head: ["Output", "Definition"],
        rows: [
          ["Median outcome", "Sample median of $S_T$; analytic $S_0 e^{(\\mu-\\sigma^2/2)T}$"],
          ["Expected value", "Sample mean of $S_T$; analytic $S_0 e^{\\mu T}$"],
          ["Confidence band", "Pointwise quantiles of $S_t$ across paths at each step"],
          ["Downside probability", "$P(S_T < S_0)$; analytic $\\Phi\\big(-(\\mu-\\sigma^2/2)\\sqrt{T}/\\sigma\\big)$"],
          ["VaR 95 / ES 95", "Loss quantile and tail mean of $S_T/S_0 - 1$"],
        ],
      },
      { t: "h", text: "Parameters and limits" },
      {
        t: "table",
        head: ["Parameter", "Range", "Notes"],
        rows: [
          ["`s0`", "> 0", "Initial price"],
          ["`mu`", "−100 % … 500 %", "Annual drift (decimal)"],
          ["`sigma`", "0 … 500 %", "Annual volatility (decimal)"],
          ["`horizon`", "(0, 10] years", ""],
          ["`paths`", "100 … 50,000", "Monte Carlo paths"],
          ["`steps`", "4 … 365", "Grid resolution for bands"],
          ["`seed`", "0 … 2³²−1", "Reproducibility"],
        ],
      },
      { t: "note", tone: "warn", text: "GBM assumes constant volatility and normally distributed log returns. Digital-asset returns show fat tails and volatility clustering, so GBM tails are typically too thin. Treat outputs as a baseline scenario analysis, not a forecast." },
    ],
  },
  {
    slug: "liquidity-intelligence",
    title: "Liquidity Intelligence",
    group: "Engines",
    summary: "Constant-product AMM execution, price impact, depth and liquidity-withdrawal scenarios.",
    blocks: [
      { t: "p", text: "The liquidity model is the constant-product market maker. With reserves $x$ (base) and $y$ (quote), the invariant is $x \\cdot y = k$ and the marginal price is $p = y/x$." },
      { t: "math", tex: "\\Delta y = \\frac{y\\,\\Delta x\\,(1-f)}{x + \\Delta x\\,(1-f)}" },
      {
        t: "table",
        head: ["Metric", "Definition"],
        rows: [
          ["Execution output", "$\\Delta y$ above"],
          ["Price impact (ex-fee)", "$1 - \\Delta y_{f=0} / (p\\,\\Delta x) = \\Delta x/(x+\\Delta x)$"],
          ["Execution efficiency", "$\\Delta y / (p\\,\\Delta x)$ — output relative to a frictionless fill at spot"],
          ["Reserve imbalance", "Relative change of each reserve, and of the marginal price, after the trade"],
          ["Depth to move price by δ", "$\\Delta x = x\\big(1/\\sqrt{1-\\delta} - 1\\big)/(1-f)$"],
        ],
      },
      { t: "h", text: "Liquidity withdrawal" },
      { t: "p", text: "A withdrawal of fraction $w$ scales both reserves by $(1-w)$, leaving the price unchanged but reducing depth. The workspace evaluates the same trade against baseline and withdrawn reserves." },
      { t: "note", tone: "warn", text: "Concentrated-liquidity pools, multi-hop routing, MEV and gas are not modelled. Reserves are user inputs; no live pool data is used yet." },
    ],
  },
  {
    slug: "contagion-engine",
    title: "Contagion Engine",
    group: "Engines",
    summary: "A transparent linear model of stress propagation on a protocol dependency graph.",
    blocks: [
      { t: "p", text: "Each node $i$ has a capital buffer $C_i$ and holds volatile collateral $V_i$. A directed edge $i \\to j$ with exposure $E_{ij}$ means node $i$ loses up to $E_{ij}$ if node $j$ is fully impaired." },
      { t: "math", tex: "h_i(0) = \\min\\!\\Big(1, \\frac{s\\,V_i}{C_i}\\Big), \\qquad \\Lambda_{ij} = \\frac{(1-R)\\,\\kappa\\,E_{ij}}{C_i}" },
      { t: "math", tex: "h_i(t+1) = \\min\\!\\Big(1,\; h_i(t) + \\sum_j \\Lambda_{ij}\\big(h_j(t) - h_j(t-1)\\big)\\Big)" },
      { t: "p", text: "$h_i \\in [0,1]$ is the fraction of node $i$'s buffer lost; $s$ is the collateral price shock, $R$ the recovery rate and $\\kappa$ a global exposure multiplier. Only new distress propagates in each round, so cycles do not double count. The sequence is monotone and bounded, and therefore converges." },
      {
        t: "table",
        head: ["Output", "Definition"],
        rows: [
          ["Direct loss", "$\\sum_i h_i(0)\\,C_i$"],
          ["Contagion loss", "Total loss minus direct loss"],
          ["Systemic impact", "$\\sum_i h_i C_i / \\sum_i C_i$"],
          ["Impaired node", "$h_i = 1$"],
        ],
      },
      { t: "note", tone: "warn", text: "The default network is illustrative: generic archetypes with made-up round numbers, not real protocols or balances. The model is linear, ignores fire-sale price feedback and liquidation mechanics, and should be read as a structural sensitivity tool." },
    ],
  },
  {
    slug: "portfolio-optimization",
    title: "Portfolio & optimisation",
    group: "Engines",
    summary: "Portfolio risk metrics, mean–variance optimisation with constraints, the efficient frontier, and QUBO selection.",
    blocks: [
      { t: "h", text: "Portfolio risk" },
      { t: "p", text: "The portfolio workspace reports expected return, volatility, Value at Risk (VaR), Expected Shortfall (ES, also called conditional VaR), the diversification ratio and Euler risk contributions." },
      { t: "math", tex: "\\mu_p = w^\\top\\mu, \\quad \\sigma_p = \\sqrt{w^\\top \\Sigma w}, \\quad \\Sigma = D R D" },
      { t: "math", tex: "\\mathrm{VaR}_\\alpha = -\\big(\\mu_p h - z_\\alpha \\sigma_p \\sqrt{h}\\big), \\quad \\mathrm{ES}_\\alpha = -\\Big(\\mu_p h - \\sigma_p\\sqrt{h}\\,\\frac{\\varphi(z_\\alpha)}{1-\\alpha}\\Big)" },
      { t: "p", text: "Risk contributions use the Euler decomposition $RC_i = w_i (\\Sigma w)_i / \\sigma_p$, which sums to $\\sigma_p$. The diversification ratio is $\\sum_i w_i\\sigma_i / \\sigma_p$ and the effective number of holdings is $1/\\sum_i w_i^2$. A seeded Monte Carlo VaR/ES is computed as a cross-check." },
      { t: "h", text: "Mean–variance optimisation" },
      { t: "math", tex: "\\min_w \; \\tfrac{1}{2} w^\\top\\Sigma w - \\gamma\\,\\mu^\\top w \\quad \\text{s.t.} \\quad \\textstyle\\sum_i w_i = 1,\; \\ell_i \\le w_i \\le u_i" },
      { t: "p", text: "The convex problem is solved with FISTA (accelerated projected gradient, step $1/\\lambda_{\\max}(\\Sigma)$). Projection onto the capped simplex is exact, by bisection on the budget multiplier. Sweeping $\\gamma$ traces the efficient frontier; the maximum-Sharpe portfolio is located on it by golden-section search; a target return is met by bisection on $\\gamma$." },
      { t: "h", text: "QUBO selection" },
      { t: "math", tex: "E(x) = \\frac{\\lambda}{k^2} x^\\top \\Sigma x - \\frac{1}{k}\\mu^\\top x + P\\Big(\\sum_i x_i - k\\Big)^2, \\quad x \\in \\{0,1\\}^n" },
      { t: "p", text: "Choosing exactly $k$ equally weighted assets is written as a QUBO and solved by a classical annealing heuristic (single-bit flips, geometric cooling, restarts). For $n \\le 16$ the workspace also runs exhaustive search and reports the optimality gap." },
      { t: "note", tone: "info", text: "This is classical computation. The QUBO is the same object a quantum annealer would accept, which is why the module is described as quantum-inspired." },
    ],
  },
  {
    slug: "mathematical-assumptions",
    title: "Mathematical assumptions",
    group: "Reference",
    summary: "Every modelling assumption in one place.",
    blocks: [
      {
        t: "table",
        head: ["Engine", "Assumption", "Consequence"],
        rows: [
          ["Probability", "Constant μ and σ; log-normal prices", "Tails too thin for crypto assets; no volatility clustering"],
          ["Probability", "Annual units; $T$ in years", "Use σ annualised with the same day count as μ"],
          ["Liquidity", "Constant product $x y = k$; fee on input", "Not valid for concentrated-liquidity or order-book venues"],
          ["Contagion", "Linear loss transmission; fixed recovery", "No fire sales, no liquidation auctions, no time dimension"],
          ["Portfolio", "Multivariate normal returns; constant correlation", "Understates joint tail losses"],
          ["Optimisation", "Expected returns are inputs, not estimates", "Optimal weights are highly sensitive to μ"],
          ["Market data", "Hyperliquid perpetual mark prices as proxies", "Funding and basis differ from spot markets"],
        ],
      },
      { t: "p", text: "Expected returns in illustrative datasets are placeholders chosen for readability. They are not estimates of future performance." },
    ],
  },
  {
    slug: "data-sources",
    title: "Data sources",
    group: "Reference",
    summary: "Provenance labels, the live Hyperliquid adapter, caching and staleness.",
    blocks: [
      { t: "h", text: "Provenance labels" },
      {
        t: "table",
        head: ["Label", "Meaning"],
        rows: [
          ["LIVE", "Fetched from a public upstream API by the server, with a timestamp"],
          ["STALE", "Last successful live response, served because the upstream failed; age shown"],
          ["ILLUSTRATIVE", "Built-in example inputs chosen for readability; not market data"],
          ["USER", "Values you entered"],
        ],
      },
      { t: "h", text: "Hyperliquid (implemented)" },
      { t: "p", text: "Requests go to Hyperliquid's public info endpoint (`POST https://api.hyperliquid.xyz/info`), which requires no API key. Request types used: `metaAndAssetCtxs`, `candleSnapshot` (1d) and `l2Book`. Responses are validated with Zod; an unexpected shape is an error, not a guess." },
      {
        t: "table",
        head: ["Route", "Cache TTL", "Max stale"],
        rows: [
          ["`/api/market/snapshot`", "30 s (configurable)", "15 min"],
          ["`/api/market/candles`", "10 min", "6 h"],
          ["`/api/market/book`", "10 s", "5 min"],
        ],
      },
      { t: "h", text: "Planned adapters" },
      { t: "list", items: ["Decentralised exchange pool reserves via RPC", "Lending-protocol markets (utilisation, collateral factors)", "Generic blockchain RPC endpoints with server-side keys", "Public reference-price APIs"] },
      { t: "note", tone: "warn", text: "If an upstream request fails and there is no cached response, the API returns HTTP 502 and the terminal shows the error. No fallback numbers are generated." },
    ],
  },
  {
    slug: "api-reference",
    title: "API reference",
    group: "Reference",
    summary: "HTTP routes served by the application.",
    blocks: [
      { t: "p", text: "All routes return JSON. Market routes are rate-limited to 60 requests per minute per client and return HTTP 429 with a `Retry-After` header when exceeded." },
      { t: "h", text: "GET /api/health" },
      { t: "code", lang: "json", code: '{\n  "status": "ok",\n  "time": "2026-12-07T12:00:00.000Z",\n  "engines": ["probability", "liquidity", "contagion", "portfolio", "optimization", "qubo"],\n  "adapters": [{ "id": "hyperliquid", "status": "implemented" }, { "id": "dex", "status": "planned" }]\n}' },
      { t: "h", text: "GET /api/market/snapshot" },
      { t: "p", text: "Perpetual asset contexts: mark and oracle price, hourly funding, open interest, 24h notional volume." },
      {
        t: "code",
        lang: "json",
        title: "Response envelope (shape)",
        code: '{\n  "source": "Hyperliquid",\n  "endpoint": "POST /info {type: metaAndAssetCtxs}",\n  "provenance": "live",\n  "fetchedAt": "<ISO-8601>",\n  "ageSeconds": 4,\n  "cached": true,\n  "stale": false,\n  "data": [{ "coin": "<symbol>", "markPx": 0, "oraclePx": 0, "funding": 0, "openInterest": 0, "prevDayPx": 0, "dayNtlVlm": 0, "premium": 0 }]\n}',
      },
      { t: "h", text: "GET /api/market/candles?coins=BTC,ETH&days=120" },
      { t: "p", text: "Daily candles for 1–6 symbols over 14–365 days. `data` maps each symbol to an array of `{ t, o, h, l, c, v }`." },
      { t: "h", text: "GET /api/market/book?coin=BTC" },
      { t: "p", text: "Level-2 order book snapshot: `{ time, bids: [{ px, sz, n }], asks: [...] }`." },
      { t: "h", text: "Errors" },
      { t: "code", lang: "json", code: '{ "error": "Upstream did not respond within 8s.", "source": "Hyperliquid", "retryable": true }' },
    ],
  },
  {
    slug: "sdk-architecture",
    title: "SDK architecture",
    group: "Integration",
    summary: "How the engines are packaged today and the planned SDK and agent interfaces.",
    blocks: [
      { t: "p", text: "Engines in `src/lib/engines` are framework-free, side-effect-free TypeScript. They can be imported directly today:" },
      {
        t: "code",
        lang: "ts",
        code: 'import { runGbm } from "@/lib/engines/gbm";\nimport { analyzeAmm } from "@/lib/engines/amm";\n\nconst r = runGbm({ s0: 100, mu: 0.05, sigma: 0.6, horizon: 1, paths: 10_000, steps: 64, seed: 42 });\nconsole.log(r.terminal.median, r.terminal.probBelowStart);\n\nconst a = analyzeAmm({ reserveBase: 1_000, reserveQuote: 2_000_000, tradeSize: 25, fee: 0.003, withdrawal: 0.3, direction: "sellBase" });\nconsole.log(a.stressed.priceImpact);',
      },
      { t: "h", text: "Planned: @qorvant/sdk" },
      { t: "note", tone: "info", text: "The following is a design, not a published package." },
      { t: "list", items: ["`engines` — the modules above, published as an ESM package with typed inputs and outputs.", "`data` — typed clients for the market routes, including provenance and staleness metadata.", "`agents` — an interface for research agents: a typed tool registry over engines and data adapters, run logs, and report generation. Agents will only call documented engines and will record every input they used."] },
      { t: "code", lang: "ts", title: "Planned agent tool interface (design sketch)", code: "interface ResearchTool<I, O> {\n  name: string;\n  description: string;\n  input: ZodType<I>;\n  run(input: I, ctx: { seed: number; log: (e: RunEvent) => void }): Promise<O>;\n}" },
    ],
  },
  {
    slug: "limitations",
    title: "Limitations",
    group: "Reference",
    summary: "What Qorvant does not do, stated explicitly.",
    blocks: [
      {
        t: "list",
        items: [
          "No quantum hardware is used. Optimisation is classical.",
          "Models are stylised. GBM, constant-product and linear contagion are baselines, not market replicas.",
          "Only one live data source (Hyperliquid perpetuals) is integrated.",
          "Saved configurations live in your browser's localStorage and are not synchronised.",
          "The in-memory cache and rate limiter are per server instance; a multi-instance deployment needs a shared store.",
          "Nothing here is investment advice. Outputs depend entirely on the assumptions entered.",
          "Research Agents are not implemented.",
        ],
      },
    ],
  },
  {
    slug: "integration-guide",
    title: "Integration guide",
    group: "Integration",
    summary: "Run locally, deploy, configure, and add a new data adapter.",
    blocks: [
      { t: "h", text: "Run locally" },
      { t: "code", lang: "bash", code: "npm install\nnpm run dev      # http://localhost:3000\nnpm test         # numerical test suite\nnpm run build    # production build" },
      { t: "h", text: "Configuration" },
      { t: "p", text: "Copy `.env.example` to `.env.local`. All variables are optional. Server-only variables never reach the browser; only variables prefixed `NEXT_PUBLIC_` are exposed, and those contain no secrets." },
      { t: "h", text: "Deploy" },
      { t: "p", text: "The app is a standard Next.js project and deploys to Vercel without extra configuration. Market routes are dynamic serverless functions; all other pages are statically generated." },
      { t: "h", text: "Adding a data adapter" },
      {
        t: "list",
        ordered: true,
        items: [
          "Create `src/lib/market/<source>.ts` marked `server-only`. Validate every response with Zod.",
          "Wrap the fetch in `cached(key, ttl, maxStale, loader)` so responses carry timestamps and stale flags.",
          "Expose it through a route under `src/app/api/market/` using `limited()`, `envelope()` and `failure()`.",
          "Register it in `DATA_ADAPTERS` with an honest status.",
          "Keep credentials in server environment variables only.",
        ],
      },
      { t: "code", lang: "ts", title: "Route template", code: 'export async function GET(req: Request) {\n  const blocked = limited(req);\n  if (blocked) return blocked;\n  try {\n    const r = await cached("src:key", TTL_MS, MAX_STALE_MS, fetchSomething);\n    return envelope(r, "Source", "endpoint description");\n  } catch (e) {\n    return failure(e, "Source");\n  }\n}' },
    ],
  },
];

export function docPlainText(d: DocSection): string {
  return d.blocks
    .map((b) => {
      switch (b.t) {
        case "p":
        case "h":
        case "note":
          return b.text;
        case "list":
          return b.items.join(" ");
        case "table":
          return [...b.head, ...b.rows.flat()].join(" ");
        case "code":
          return b.code;
        case "math":
          return b.tex;
      }
    })
    .join(" ")
    .replace(/[`$\\{}]/g, " ")
    .replace(/\s+/g, " ");
}
