"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav, site } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  const cta = site.montraUrl ? (
    <a href={site.montraUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
      Trade on Montra <span aria-hidden>↗</span>
    </a>
  ) : (
    <Link href="/token" className="btn btn-primary btn-sm">
      Launching on Montra
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-sea/95 backdrop-blur-[2px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-brass focus:px-3 focus:py-1 focus:text-sea">
        Skip to content
      </a>
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-5 md:px-10">
        <Link href="/" aria-label="Mercator home">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors hover:text-fg ${pathname.startsWith(item.href) ? "text-fg" : "text-muted"}`}
            >
              {item.label}
            </Link>
          ))}
          <span className="ml-3">{cta}</span>
        </nav>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center border border-line md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            {open ? <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" /> : <path d="M2 5h12M2 11h12" stroke="currentColor" />}
          </svg>
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line px-5 py-4 md:hidden">
          <ul className="flex flex-col gap-3">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="font-mono text-xs uppercase tracking-[0.12em]">
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">{cta}</li>
          </ul>
        </nav>
      )}
    </header>
  );
}
