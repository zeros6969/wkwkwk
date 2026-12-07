"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";

export interface DocIndexEntry {
  slug: string;
  title: string;
  group: string;
  text: string;
}

export function DocsSidebar({ index }: { index: DocIndexEntry[] }) {
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const terms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return index
      .map((d) => {
        const hay = `${d.title} ${d.text}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return null;
        const score = terms.reduce((s, t) => s + (d.title.toLowerCase().includes(t) ? 10 : 0) + hay.split(t).length - 1, 0);
        const pos = d.text.toLowerCase().indexOf(terms[0]);
        const snippet = pos >= 0 ? `${pos > 40 ? "…" : ""}${d.text.slice(Math.max(0, pos - 40), pos + 90)}…` : d.text.slice(0, 120);
        return { d, score, snippet };
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort((a, b) => b.score - a.score);
  }, [q, index]);

  const groups = ["Overview", "Engines", "Reference", "Integration"];
  const current = pathname === "/docs" ? "introduction" : pathname.split("/")[2];

  return (
    <div className="lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)] lg:overflow-y-auto lg:py-10">
      <label htmlFor="doc-search" className="label">
        Search documentation
      </label>
      <input
        id="doc-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="e.g. value at risk, QUBO, cache"
        className="field mt-2 h-10"
        autoComplete="off"
      />
      {q.trim() && (
        <div className="mt-3 border border-line" role="region" aria-live="polite" aria-label="Search results">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-muted">No sections match “{q}”.</p>
          ) : (
            <ul>
              {results.map(({ d, snippet }) => (
                <li key={d.slug} className="border-b border-line-2 last:border-0">
                  <Link href={`/docs/${d.slug}`} className="block px-3 py-2.5 hover:bg-ink-2" onClick={() => setQ("")}>
                    <div className="text-[14px] text-fg">{d.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[12px] text-muted">{snippet}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <button type="button" className="btn btn-ghost btn-sm mt-4 w-full justify-between lg:hidden" aria-expanded={open} aria-controls="docs-nav" onClick={() => setOpen((v) => !v)}>
        Contents <span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      <nav id="docs-nav" aria-label="Documentation" className={`${open ? "block" : "hidden"} mt-6 lg:block`}>
        {groups.map((g) => (
          <div key={g} className="mb-6">
            <div className="label mb-2">{g}</div>
            <ul className="border-l border-line">
              {index
                .filter((d) => d.group === g)
                .map((d) => {
                  const active = d.slug === current;
                  return (
                    <li key={d.slug}>
                      <Link
                        href={`/docs/${d.slug}`}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpen(false)}
                        className={`-ml-px block border-l py-1.5 pl-4 text-[14px] transition-colors ${active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"}`}
                      >
                        {d.title}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
