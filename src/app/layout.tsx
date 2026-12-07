import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-sans/300.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Qorvant — Quantitative Intelligence Infrastructure", template: "%s · Qorvant" },
  description: site.description,
  applicationName: "Qorvant",
  keywords: ["quantitative finance", "probabilistic modeling", "systemic risk", "liquidity", "DeFi", "portfolio optimization", "QUBO"],
  openGraph: {
    type: "website",
    siteName: "Qorvant",
    title: "Qorvant — Markets are not deterministic.",
    description: site.description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Qorvant — Markets are not deterministic.", description: site.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#101310", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink text-fg">{children}</body>
    </html>
  );
}
