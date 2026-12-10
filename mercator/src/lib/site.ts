const env = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

const contract = env(process.env.NEXT_PUBLIC_TOKEN_CONTRACT);
const explorer = env(process.env.NEXT_PUBLIC_EXPLORER_URL);

export const site = {
  name: "Mercator",
  ticker: env(process.env.NEXT_PUBLIC_TOKEN_TICKER) ?? "MERC",
  url: env(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  tagline: "Chart the market before you sail it.",
  description:
    "Mercator is market cartography for Elysium: live maps of Hyperliquid perpetuals, a co-movement projection of the most traded assets, and a launch-curve simulator for Montra-style token launches.",
  network: "Elysium",
  launchpad: "Montra",
  contract,
  montraUrl: env(process.env.NEXT_PUBLIC_MONTRA_URL),
  explorerTokenUrl: contract && explorer ? `${explorer.replace(/\/$/, "")}/token/${contract}` : null,
  xUrl: env(process.env.NEXT_PUBLIC_X_URL),
  telegramUrl: env(process.env.NEXT_PUBLIC_TELEGRAM_URL),
};

export const live = site.contract !== null;

export const nav = [
  { href: "/atlas", label: "Atlas" },
  { href: "/launch", label: "Launch curve" },
  { href: "/token", label: `$${site.ticker}` },
];
