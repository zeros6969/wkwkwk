import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `Mercator ($${site.ticker}): market cartography for Elysium`, template: "%s · Mercator" },
  description: site.description,
  applicationName: "Mercator",
  openGraph: { type: "website", siteName: "Mercator", title: `Mercator: ${site.tagline}`, description: site.description, url: "/" },
  twitter: { card: "summary_large_image", title: `Mercator: ${site.tagline}`, description: site.description },
};

export const viewport: Viewport = { themeColor: "#0b1520", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-sea text-fg">
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
