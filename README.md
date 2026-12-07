# Qorvant

**Beyond the single outcome.** · Ticker (proposed): QVNT

Qorvant is quantum-inspired, quantitative financial-intelligence infrastructure for decentralised markets. This repository contains the public website, an interactive research terminal with working computational engines, a research archive, and the documentation.

All computation runs on classical hardware. "Quantum-inspired" refers to the QUBO problem formulation used in the optimisation module. No quantum computer is used.

## What's in the box

| Route | What it is |
| --- | --- |
| `/` | Landing page: hero probability field (canvas), infrastructure modules with status, technology, architecture, data sources, research, access model |
| `/terminal` | Research terminal overview |
| `/terminal/probability` | Geometric Brownian motion: trajectories, confidence bands, terminal distribution, downside probability, VaR/ES, analytic cross-checks |
| `/terminal/liquidity` | Constant-product AMM: execution output, price impact, efficiency, reserve imbalance, depth, liquidity withdrawal |
| `/terminal/contagion` | Editable dependency graph with linear (DebtRank-style) stress propagation and round-by-round playback |
| `/terminal/portfolio` | Expected return, volatility, parametric and Monte Carlo VaR/ES, diversification, Euler risk contributions |
| `/terminal/optimization` | Long-only mean–variance with bounds (FISTA), efficient frontier, max-Sharpe / target-return / utility objectives, QUBO selection solved by classical annealing and checked against exhaustive search |
| `/terminal/market` | Live Hyperliquid data: funding, open interest, momentum, realised-volatility regimes, correlation, order-book imbalance |
| `/terminal/workspace` | Notes (autosaved locally), all saved configurations, JSON import/export |
| `/terminal/settings` | Default seed, decimals, live-data toggle, reduced motion, clear local data |
| `/research` | Research topics and working notes (none are published papers) |
| `/docs` | Searchable documentation: architecture, methodology, engines, assumptions, data sources, API, SDK, limitations, integration |
| `/api/health`, `/api/market/{snapshot,candles,book}` | Server routes |

## Honesty rules the code follows

- Every displayed number is computed from stated inputs; random runs are seeded and reproducible.
- Built-in example inputs are labelled **Illustrative**. The contagion network uses generic archetypes, not real protocols.
- Live data comes only from public, documented endpoints via server routes. If the upstream fails, the API returns HTTP 502 and the terminal shows the failure. It never substitutes numbers. A cached response is served only when it is explicitly flagged **stale**, with its age.
- No fabricated users, TVL, partners, papers, prices or checkout flows.

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000.

```bash
npm test
```

```bash
npm run build && npm start
```

## Configuration

Copy `.env.example` to `.env.local`. Everything is optional.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical URL for metadata and Open Graph |
| `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_X_URL` | public | Footer social links; shown as "pending" while empty |
| `HYPERLIQUID_INFO_URL` | server | Override the Hyperliquid info endpoint (defaults to the public one) |
| `MARKET_CACHE_TTL_SECONDS` | server | Snapshot cache TTL (default 30) |

No API keys are needed. If you add an adapter that needs one, keep it in a server-only variable (no `NEXT_PUBLIC_` prefix) and read it only from files marked `import "server-only"`.

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import it in Vercel. The Next.js framework preset needs no changes.
3. Optionally set the environment variables above.

Pages are statically generated; `/api/*` routes run as serverless functions. The market cache and rate limiter are in memory per instance. For multi-instance production traffic, replace `src/lib/market/cache.ts` and `rateLimit.ts` with a shared store behind the same interfaces.

## Project structure

```
src/
  app/
    (site)/            landing, research, docs (shared header/footer)
    terminal/          terminal shell + [workspace] routes
    api/               health and market-data routes
  components/          brand, visualisations, docs renderer
    terminal/          workspaces, UI primitives, charts
  lib/
    engines/           rng, stats, linalg, gbm, amm, contagion, portfolio, optimize, marketStats, dispatch
    market/            Hyperliquid adapter, cache, rate limit, response envelopes
    content/           modules, research topics, documentation
    schemas.ts         Zod input validation
    storage.ts         localStorage configurations, notes, settings
    useCompute.ts      Web Worker runner with main-thread fallback
  workers/             compute.worker.ts
tests/                 Vitest numerical verification
```

## Numerical tests

`npm test` runs checks against closed-form results, including:

- RNG reproducibility and N(0, 1) moments; normal CDF and inverse CDF
- GBM terminal mean within 4 standard errors of S₀e^{μT}, the exact median, downside probability against the log-normal CDF, and the σ = 0 limit
- AMM invariant (k preserved without fees, grows with fees), the closed-form output, impact = Δx/(x+Δx), and depth-for-price-move
- Contagion: a linear chain, the recovery rate, monotonicity in the shock, and the geometric series in a two-node cycle (no double counting)
- Portfolio: single-asset VaR/ES closed forms, Euler contributions summing to σₚ, σ/√2 and DR = √2 for two uncorrelated assets, Monte Carlo against parametric values, and rejection of a correlation matrix that is not positive definite
- Optimisation: two-asset minimum variance, the unconstrained tangency portfolio, box constraints, target return, a monotone frontier, and infeasibility detection
- QUBO energy equals the explicit objective; annealing reaches the exhaustive optimum
- Market statistics: log returns, √365 annualisation, regime terciles, aligned correlation, and book imbalance

## Limitations

The models are stylised baselines (constant-parameter GBM, constant-product AMM, linear contagion, Gaussian portfolio risk). Only Hyperliquid is integrated live. Research Agents are planned, not built. This is research software, not investment advice. See `/docs/limitations`.
