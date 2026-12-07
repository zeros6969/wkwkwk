"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav } from "@/lib/site";
import { Logo } from "./Logo";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-[2px]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:bg-accent focus:px-3 focus:py-1 focus:text-ink">
        Skip to content
      </a>
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 md:px-10">
        <Link href="/" aria-label="Qorvant — home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden items-center md:flex">
          <ul className="flex items-center">
            {nav.map((item, i) => (
              <li key={item.href} className="flex items-center">
                <Link
                  href={item.href}
                  className={`px-4 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors hover:text-fg ${
                    pathname.startsWith(item.href) && item.href !== "/#infrastructure" && item.href !== "/#technology" ? "text-fg" : "text-muted"
                  }`}
                >
                  <span className="mr-1.5 text-[9px] text-line">{String(i + 1).padStart(2, "0")}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/terminal" className="btn btn-primary btn-sm ml-4">
            Launch Terminal <span aria-hidden>→</span>
          </Link>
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
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-ink md:hidden">
          <ul className="px-5 py-3">
            {nav.map((item, i) => (
              <li key={item.href} className="border-b border-line-2 last:border-0">
                <Link href={item.href} className="flex items-baseline gap-3 py-3.5 font-display text-xl" onClick={() => setOpen(false)}>
                  <span className="num text-[10px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <Link href="/terminal" className="btn btn-primary w-full justify-center" onClick={() => setOpen(false)}>
              Launch Terminal →
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
