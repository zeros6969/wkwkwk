import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark } from "./Logo";

export function SiteFooter() {
  const links: { label: string; href: string; external?: boolean }[] = [
    { label: "Infrastructure", href: "/#infrastructure" },
    { label: "Research", href: "/research" },
    { label: "Documentation", href: "/docs" },
    { label: "Terminal", href: "/terminal" },
  ];
  const social = [
    { label: "GitHub", href: site.social.github },
    { label: "X", href: site.social.x },
  ];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid gap-10 py-16 md:grid-cols-12 md:py-24">
          <p className="font-display text-[clamp(1.75rem,4vw,3.25rem)] font-light leading-[1.05] tracking-[-0.02em] md:col-span-9">
            Complexity is not noise.
            <br />
            <span className="text-muted">It is information waiting to be understood.</span>
          </p>
        </div>
        <div className="grid gap-8 border-t border-line py-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <LogoMark size={20} className="text-accent" />
              <span className="font-display text-sm tracking-[0.22em]">QORVANT</span>
            </div>
            <p className="mt-3 text-sm text-muted">Quantum-inspired financial intelligence.</p>
            <p className="label mt-6 normal-case tracking-normal">
              Research software. Not investment advice. All computation runs on classical hardware.
            </p>
          </div>
          <nav aria-label="Footer" className="md:col-span-7">
            <ul className="flex flex-wrap gap-x-8 gap-y-3 md:justify-end">
              {links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="link-u font-mono text-xs uppercase tracking-[0.08em] text-muted hover:text-fg">
                    {l.label}
                  </Link>
                </li>
              ))}
              {social.map((s) => (
                <li key={s.label}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="link-u font-mono text-xs uppercase tracking-[0.08em] text-muted hover:text-fg">
                      {s.label} ↗
                    </a>
                  ) : (
                    <span className="font-mono text-xs uppercase tracking-[0.08em] text-line" title="Official account not yet published">
                      {s.label} <span className="text-[10px]">· pending</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-col justify-between gap-2 border-t border-line-2 py-5 sm:flex-row">
          <span className="label">© {new Date().getFullYear()} Qorvant · {site.tagline}</span>
          <span className="label">v0.1 · research preview</span>
        </div>
      </div>
    </footer>
  );
}
