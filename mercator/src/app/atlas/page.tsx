import type { Metadata } from "next";
import { AtlasView } from "@/components/AtlasView";

export const metadata: Metadata = { title: "Atlas", description: "Hyperliquid perpetuals on a compass rose: 24h move against funding, sized by open interest." };

export default function AtlasPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-14 md:px-10">
      <p className="label">Instrument I</p>
      <h1 className="display mt-3 text-5xl font-light">Atlas</h1>
      <p className="mt-4 max-w-3xl leading-relaxed text-[#cfc7b4]">
        Every liquid Hyperliquid perpetual on one chart. East is up on the day, west is down. North means longs are paying funding, south means shorts are.
        Where a market sits tells you which side is crowded and whether price agrees with them.
      </p>
      <div className="mt-10">
        <AtlasView />
      </div>
      <section className="mt-16 grid gap-10 border-t border-line pt-10 md:grid-cols-2">
        <div>
          <h2 className="display text-2xl">Method</h2>
          <div className="prose-m mt-4 text-sm">
            <p>
              Data: Hyperliquid&apos;s public <code>metaAndAssetCtxs</code> and <code>candleSnapshot</code> endpoints, fetched by this site&apos;s server. Markets
              under $100K of 24h volume are left off the compass.
            </p>
            <p>
              24h change is <code>mark / previous-day price − 1</code>. Funding is Hyperliquid&apos;s hourly rate × 24 × 365, a simple (not compounded) annual
              rate. Open interest is contracts × mark price.
            </p>
            <p>
              Both axes use <code>asinh(v / s)</code> with <code>s = 2%</code> for price and <code>s = 10%</code> for funding: linear near zero, logarithmic in the
              tails, so a 40% mover does not squash everything else into the centre.
            </p>
            <p>
              Projection: daily log returns aligned on common days, Pearson correlations, distances <code>√(2(1 − ρ))</code>, classical multidimensional scaling to
              two axes, and average-linkage clustering into four groups.
            </p>
          </div>
        </div>
        <div>
          <h2 className="display text-2xl">Distortions</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#c9c3b2]">
            {[
              "Funding is a snapshot of the current hourly rate. It can flip within the hour.",
              "24h change uses Hyperliquid's previous-day reference price, not a rolling 24h window to the second.",
              "Two axes cannot hold all the structure of 20 assets. The 'explains' figures say how much of it they capture; the rest is lost, like area on Mercator's map.",
              "Correlations from 90 daily returns are noisy. Treat small differences in distance as noise.",
              "Nothing here is a signal to trade. It is a map of where the crowd is standing.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-teal" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
