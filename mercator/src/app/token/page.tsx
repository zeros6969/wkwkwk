import type { Metadata } from "next";
import Link from "next/link";
import { ContractLine } from "@/components/ContractLine";
import { live, site } from "@/lib/site";

export const metadata: Metadata = { title: `$${site.ticker} token` };

export default function TokenPage() {
  const facts: [string, React.ReactNode][] = [
    ["Name", "Mercator"],
    ["Ticker", `$${site.ticker}`],
    ["Network", site.network],
    ["Launchpad", site.launchpad],
    ["Status", live ? <span className="tag tag-live">Live</span> : <span className="tag tag-warn">Not launched yet</span>],
    ["Supply at launch", "Entirely in the Montra liquidity position (Montra's standard launch)"],
    ["Team allocation", "None set aside. Any wallet holding the token bought it from the pool, on-chain."],
    ["Revenue share / governance", "None"],
  ];

  return (
    <div className="mx-auto max-w-[1080px] px-5 py-16 md:px-10">
      <p className="label">Token</p>
      <h1 className="display mt-3 text-5xl font-light md:text-6xl">${site.ticker}</h1>
      <p className="mt-5 max-w-2xl leading-relaxed text-[#cfc7b4]">
        The community token of Mercator, launched through {site.launchpad} on {site.network}. It does not unlock the instruments on this site: they stay free
        for everyone.
      </p>

      <div className="mt-10">
        <ContractLine />
        {site.montraUrl && (
          <a href={site.montraUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4">
            Trade ${site.ticker} on {site.launchpad} <span aria-hidden>↗</span>
          </a>
        )}
      </div>

      <dl className="mt-12 divide-y divide-line border-y border-line">
        {facts.map(([k, v]) => (
          <div key={k} className="grid gap-2 py-4 sm:grid-cols-[220px_1fr]">
            <dt className="label pt-0.5">{k}</dt>
            <dd className="text-sm">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-16 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="display text-3xl font-light">How a {site.launchpad} launch works</h2>
          <div className="prose-m mt-5 text-sm">
            <p>
              {site.launchpad} creates the token and its Uniswap v4 pool in a single transaction. The whole supply is placed in a liquidity position that is
              locked, so it cannot be pulled. There is no bonding curve and no presale: the price is set by the pool from the very first trade.
            </p>
            <p>
              A single-sided position like this starts holding only tokens. Each buy adds the quote asset to the pool and moves the price up the position&apos;s
              range. The <Link href="/launch" className="link-u text-fg">Launch curve</Link> simulator lets you see exactly what that means for price and
              supply sold.
            </p>
            <p>
              This description follows what {site.launchpad} and coverage of the {site.network} ecosystem say publicly. Launch parameters (starting valuation,
              fee, range) are set by {site.launchpad} and can change: read them on {site.launchpad} itself.
            </p>
          </div>
        </div>
        <div>
          <h2 className="display text-3xl font-light">Before you buy</h2>
          <ul className="mt-5 space-y-4 text-sm leading-relaxed text-[#c9c3b2]">
            {[
              `Check the contract address against this page. ${site.launchpad} is permissionless: anyone can launch another token called ${site.ticker}.`,
              "Prices of newly launched tokens can move by large multiples in minutes, in both directions. You can lose everything you put in.",
              "Nobody from Mercator will message you first, ask for a seed phrase, or ask you to send funds to an address.",
              "Holding the token gives you no claim on anything. Buy it only if you are comfortable with it going to zero.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-rhumb" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
