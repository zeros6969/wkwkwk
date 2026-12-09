import Link from "next/link";
import { ContractLine } from "@/components/ContractLine";
import { Graticule } from "@/components/Graticule";
import { site } from "@/lib/site";

const instruments = [
  {
    href: "/atlas",
    no: "I",
    name: "Atlas",
    status: "Live data",
    body: "Every liquid Hyperliquid perpetual placed on a compass rose: east-west is the day's price move, north-south is who pays funding. Bubble size is open interest. Four quarters, four different crowds.",
  },
  {
    href: "/atlas#projection",
    no: "II",
    name: "Projection",
    status: "Live data",
    body: "The most traded assets mapped by how they move together. Correlations of daily returns become distances, then classical multidimensional scaling flattens them onto a plane. Close on the map means moves together.",
  },
  {
    href: "/launch",
    no: "III",
    name: "Launch curve",
    status: "Simulator",
    body: "A token whose whole supply sits in one concentrated-liquidity position, the shape a Montra launch uses. Set supply, starting valuation and fee, then see what each buy and sell does to price, valuation and supply sold.",
  },
];

const steps = [
  { t: "One transaction", d: "Montra creates the token and its Uniswap v4 pool together. There is no presale and no separate liquidity event." },
  { t: "Whole supply in the pool", d: "The full supply goes into a locked liquidity position, so the first holders are the first buyers, the deployer included." },
  { t: "No bonding curve", d: "Price comes from the pool from the first trade. The Launch curve page shows the math of that position." },
  { t: "Trade on Elysium", d: `${site.ticker} trades on ${site.network}, the network built by Kinetiq alongside Hyperliquid.` },
];

const faq = [
  {
    q: `What is $${site.ticker}?`,
    a: `The community token of Mercator, launched through ${site.launchpad} on the ${site.network} network. It carries no claim on revenue, no governance rights and no promised utility. The instruments on this site are free and do not require holding it.`,
  },
  {
    q: "Where is the contract address?",
    a: "On the token page, and only there. Anyone can launch a token with the same name or ticker on a permissionless launchpad. If an address is not on our token page, it is not ours.",
  },
  {
    q: "Where does the market data come from?",
    a: "Hyperliquid's public info API, fetched by this site's server and cached for 30 seconds. If Hyperliquid cannot be reached the page says so. It never fills the gap with made-up numbers.",
  },
  {
    q: "Why the name?",
    a: "Gerardus Mercator published his world map in 1569. On it a line of constant compass bearing is straight, which is why sailors used it. It also distorts area toward the poles. Every map trades one truth for another; ours say which.",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <Graticule className="absolute inset-0 h-full w-full opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-sea via-sea/85 to-sea/10" aria-hidden />
        <div className="relative mx-auto max-w-[1280px] px-5 pb-20 pt-20 md:px-10 md:pb-28 md:pt-28">
          <p className="label flex flex-wrap items-center gap-2">
            <span className="tag tag-warn">
              Launching on {site.launchpad}
            </span>
            <span>{site.network} network</span>
            <span aria-hidden>·</span>
            <span>${site.ticker}</span>
          </p>
          <h1 className="display mt-6 max-w-3xl text-[44px] font-light leading-[1.02] md:text-[76px]">
            Chart the market <em className="text-brass">before</em> you sail it.
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-[#cfc7b4]">
            Mercator is market cartography for {site.network}: live maps of Hyperliquid perpetuals, a projection of how the most traded assets move together, and a
            launch-curve simulator for {site.launchpad}-style launches.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/atlas" className="btn btn-primary">
              Open the Atlas <span aria-hidden>→</span>
            </Link>
            <Link href="/launch" className="btn btn-ghost">
              Model a launch
            </Link>
          </div>
          <div className="mt-12 max-w-xl">
            <ContractLine />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-20 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="label">Instruments</p>
            <h2 className="display mt-3 text-4xl font-light md:text-5xl">Three charts, no guesswork.</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Every figure on this site is computed from live public data or from inputs you set. The method is written next to the chart.
          </p>
        </div>
        <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
          {instruments.map((i) => (
            <Link key={i.name} href={i.href} className="group flex flex-col bg-sea p-7 transition-colors hover:bg-sea-2">
              <div className="flex items-center justify-between">
                <span className="display text-2xl text-brass">{i.no}</span>
                <span className={`tag ${i.status === "Live data" ? "tag-live" : ""}`}>{i.status}</span>
              </div>
              <h3 className="display mt-8 text-3xl font-light">{i.name}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{i.body}</p>
              <span className="mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-fg/80 group-hover:text-brass">
                Open <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-sea-2">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 py-20 md:grid-cols-[1fr_1.3fr] md:px-10">
          <div>
            <p className="label">The launch</p>
            <h2 className="display mt-3 text-4xl font-light md:text-5xl">
              ${site.ticker} launches on {site.launchpad}.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-muted">
              {site.launchpad} is a token launchpad on {site.network}. This is how its standard launch works, as {site.launchpad} and coverage of the {site.network}{" "}
              ecosystem describe it. Check {site.launchpad}&apos;s own documentation for the current details before you trade.
            </p>
            <Link href="/token" className="btn btn-ghost mt-7">
              Token details <span aria-hidden>→</span>
            </Link>
          </div>
          <ol className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.t} className="bg-sea p-6">
                <span className="num text-xs text-brass">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="display mt-3 text-xl">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-20 md:px-10">
        <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="label">Course</p>
            <h2 className="display mt-3 text-4xl font-light md:text-5xl">Where we are heading.</h2>
            <p className="mt-5 text-sm leading-relaxed text-muted">A heading, not a schedule. No dates until the work is done.</p>
          </div>
          <ol className="space-y-px">
            {[
              { s: "Now", t: "Atlas, Projection and Launch curve", d: "Live on this site, free, no wallet needed." },
              { s: "Launch", t: `$${site.ticker} on ${site.launchpad}`, d: "Contract address published on the token page the moment it exists." },
              { s: "Next", t: `${site.network}-native charts`, d: `Map ${site.network} pools and launches directly once public, documented data sources for them are available.` },
              { s: "Later", t: "Bearings", d: "Alerts when a market crosses into a new quarter of the Atlas, or when co-movement clusters break apart." },
            ].map((r) => (
              <li key={r.t} className="grid grid-cols-[88px_1fr] gap-6 border-t border-line py-5">
                <span className={`num text-xs uppercase tracking-[0.1em] ${r.s === "Now" ? "text-teal" : "text-muted"}`}>{r.s}</span>
                <div>
                  <h3 className="display text-xl">{r.t}</h3>
                  <p className="mt-1 text-sm text-muted">{r.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-5 py-20 md:px-10">
          <p className="label">Questions</p>
          <div className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2">
            {faq.map((f) => (
              <div key={f.q}>
                <h3 className="display text-xl">{f.q}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
