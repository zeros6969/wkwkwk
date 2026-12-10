import Link from "next/link";
import { nav, site } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteFooter() {
  const socials = [
    { label: "X", href: site.xUrl },
    { label: "Telegram", href: site.telegramUrl },
    { label: "Montra", href: site.montraUrl },
  ];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{site.tagline} Market cartography for the {site.network} network.</p>
        </div>
        <div>
          <p className="label mb-3">Instruments</p>
          <ul className="space-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link className="link-u" href={n.href}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-3">Channels</p>
          <ul className="space-y-2 text-sm">
            {socials.map((s) => (
              <li key={s.label}>
                {s.href ? (
                  <a className="link-u" href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label} ↗
                  </a>
                ) : (
                  <span className="text-muted">
                    {s.label} <span className="text-xs">(published at launch)</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1280px] px-5 py-6 text-xs leading-relaxed text-muted md:px-10">
          ${site.ticker} is a community token with no promise of profit, revenue share or utility beyond what this site describes. Tokens launched on{" "}
          {site.launchpad} can lose all of their value. Nothing here is financial advice. Market data comes from Hyperliquid&apos;s public API and can be
          delayed or unavailable. Only the contract address on the <Link href="/token" className="link-u text-fg">token page</Link> is official.
        </p>
      </div>
    </footer>
  );
}
