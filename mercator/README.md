# Mercator ($MERC)

**Chart the market before you sail it.**

Mercator is market cartography for the Elysium network. The token, $MERC, launches on Montra, Elysium's token launchpad. This folder holds the website and its three working instruments.

| Route | What it is |
| --- | --- |
| `/` | Landing page: live Mercator graticule (Tissot circles, rhumb line), instruments, how a Montra launch works, course, FAQ |
| `/atlas` | **Atlas**: every liquid Hyperliquid perp on a compass rose (24h change × funding, bubble = open interest), quarter breakdown, sortable market table. **Projection**: the 20 most traded perps placed by co-movement of 90 days of daily returns (correlation distance → classical MDS → average-linkage groups) |
| `/launch` | **Launch curve**: concentrated-liquidity simulator for a token whose whole supply sits in one locked position (the Montra launch shape): curve, milestones, editable trade tape, next-buy quote |
| `/token` | $MERC facts, official contract address (from env), how the launch works, safety notes |
| `/api/health`, `/api/atlas/snapshot`, `/api/atlas/projection` | Server routes |

## Honesty rules the code follows

- Market numbers come only from Hyperliquid's public info API through the server routes. If the upstream fails the API returns HTTP 502 and the page says so; a cached value is served only when flagged **stale**.
- Launch-curve defaults are labelled **Illustrative**. They are not Montra's parameters; enter the real ones from Montra.
- The contract address, Montra link, explorer and socials come from environment variables. Until they are set the site says "published at launch" instead of guessing.

## Run it

Requires Node.js 20 or newer. From this folder:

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

## Going live on Montra

After the token is created on Montra, set these (in `.env.local`, or in your host's environment settings) and redeploy:

```
NEXT_PUBLIC_TOKEN_CONTRACT=0x…          # the address Montra created
NEXT_PUBLIC_MONTRA_URL=https://…        # the token's page on Montra
NEXT_PUBLIC_EXPLORER_URL=https://…      # Elysium block explorer base URL
NEXT_PUBLIC_X_URL=https://x.com/…
NEXT_PUBLIC_TELEGRAM_URL=https://t.me/…
NEXT_PUBLIC_SITE_URL=https://your-domain
```

The header button switches from "Launching on Montra" to "Trade on Montra", the token status turns **Live**, and the contract appears with copy and explorer buttons.

Deploying on Vercel: create a project from this repository and set **Root Directory** to `mercator`.

## Layout

```
src/lib/engines/launch.ts      concentrated-liquidity launch math
src/lib/engines/atlas.ts       compass quarters, asinh axes, OI-weighted summary
src/lib/engines/projection.ts  returns, correlation, classical MDS, clustering
src/lib/market/                Hyperliquid adapter (Zod-validated), TTL cache, rate limit
src/components/                Graticule hero, AtlasView, LaunchSimulator, header/footer
tests/                         engine tests (vitest)
```

Not financial advice. Tokens launched on a permissionless launchpad can lose all of their value.
