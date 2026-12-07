/** Site-wide configuration. Social URLs stay empty until official accounts exist. */
export const site = {
  name: "Qorvant",
  ticker: "QVNT",
  tagline: "Beyond the single outcome.",
  description:
    "Qorvant develops quantum-inspired computational infrastructure for understanding liquidity, uncertainty, and systemic risk across decentralized financial markets.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  social: {
    github: process.env.NEXT_PUBLIC_GITHUB_URL || "",
    x: process.env.NEXT_PUBLIC_X_URL || "",
  },
};

export const nav = [
  { href: "/#infrastructure", label: "Infrastructure" },
  { href: "/research", label: "Research" },
  { href: "/#technology", label: "Technology" },
  { href: "/docs", label: "Documentation" },
];
