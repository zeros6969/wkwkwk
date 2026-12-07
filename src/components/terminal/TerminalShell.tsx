"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { WORKSPACES } from "@/lib/workspaces";

function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString().slice(11, 19));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="num text-[11px] text-muted">{now ? `${now} UTC` : "—"}</span>;
}

export function TerminalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const items = [{ slug: "", label: "Overview", code: "OVR" }, ...WORKSPACES];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#workspace" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:bg-accent focus:px-3 focus:py-1 focus:text-ink">
        Skip to workspace
      </a>
      <header className="sticky top-0 z-40 flex h-11 items-center justify-between border-b border-line bg-ink px-3 md:px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center border border-line lg:hidden"
            aria-label={open ? "Close workspace menu" : "Open workspace menu"}
            aria-expanded={open}
            aria-controls="terminal-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              {open ? <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" /> : <path d="M1 4h12M1 10h12" stroke="currentColor" />}
            </svg>
          </button>
          <Link href="/" className="flex items-center gap-2" aria-label="Qorvant — home">
            <LogoMark size={18} className="text-accent" />
            <span className="font-display text-[13px] tracking-[0.2em]">QORVANT</span>
          </Link>
          <span className="hidden h-4 w-px bg-line sm:block" />
          <span className="label hidden sm:inline">Research Terminal · v0.1</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="label hidden md:inline">Classical compute · browser</span>
          <Clock />
          <Link href="/docs" className="label hidden hover:text-fg sm:inline">
            Docs ↗
          </Link>
        </div>
      </header>
      <div className="flex flex-1">
        <nav
          id="terminal-nav"
          aria-label="Workspaces"
          className={`${open ? "block" : "hidden"} fixed inset-x-0 bottom-0 top-11 z-30 overflow-y-auto border-r border-line bg-ink lg:sticky lg:top-11 lg:block lg:h-[calc(100vh-2.75rem)] lg:w-60 lg:shrink-0`}
        >
          <div className="label px-4 pb-2 pt-5">Workspaces</div>
          <ul>
            {items.map((w) => {
              const href = w.slug ? `/terminal/${w.slug}` : "/terminal";
              const active = w.slug ? pathname === href : pathname === "/terminal";
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 border-l-2 px-4 py-2.5 text-[13.5px] transition-colors ${
                      active ? "border-accent bg-ink-2 text-fg" : "border-transparent text-muted hover:bg-ink-2 hover:text-fg"
                    } ${w.slug === "settings" || w.slug === "workspace" ? "" : ""}`}
                  >
                    <span className={`num w-8 text-[10px] ${active ? "text-accent" : "text-line"}`}>{w.code}</span>
                    {w.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mx-4 mt-6 border-t border-line pt-4">
            <div className="label">Provenance</div>
            <ul className="mt-2 space-y-1.5 text-[11.5px] text-muted">
              <li>
                <span className="text-accent">●</span> Live — public API, timestamped
              </li>
              <li>
                <span className="text-warn">◐</span> Stale — last good response
              </li>
              <li>○ Illustrative — example inputs</li>
            </ul>
          </div>
          <div className="mx-4 mt-6 border-t border-line pb-6 pt-4">
            <Link href="/" className="label hover:text-fg">
              ← Back to site
            </Link>
          </div>
        </nav>
        <main id="workspace" className="min-w-0 flex-1 px-3 py-5 md:px-6 md:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
