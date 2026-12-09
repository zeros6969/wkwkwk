"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CHANGE_SCALE, FUNDING_SCALE, QUARTERS, stretch, type AtlasPoint, type AtlasSummary, type Quarter } from "@/lib/engines/atlas";
import type { Projection } from "@/lib/engines/projection";
import { pct, pctAbs, usd } from "@/lib/format";

interface Envelope<T> {
  source: string;
  fetchedAt: string;
  ageSeconds: number;
  stale: boolean;
  warning?: string;
  data: T;
}
type Load<T> = { state: "loading" } | { state: "error"; message: string } | { state: "ok"; env: Envelope<T> };

const QCOLOR: Record<Quarter, string> = { NE: "var(--color-brass)", NW: "var(--color-rhumb)", SE: "var(--color-teal)", SW: "var(--color-slate)" };
const CLUSTER = ["var(--color-brass)", "var(--color-teal)", "var(--color-rhumb)", "var(--color-slate)", "var(--color-fg)"];

function useEndpoint<T>(url: string, refreshMs: number) {
  const [s, setS] = useState<Load<T>>({ state: "loading" });
  const load = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) setS({ state: "error", message: body?.error ?? `HTTP ${res.status}` });
      else setS({ state: "ok", env: body as Envelope<T> });
    } catch {
      setS({ state: "error", message: "Could not reach the Mercator server." });
    }
  }, [url]);
  useEffect(() => {
    load();
    const id = setInterval(load, refreshMs);
    return () => clearInterval(id);
  }, [load, refreshMs]);
  return { s, reload: load };
}

function Provenance({ env, onRefresh }: { env: Envelope<unknown>; onRefresh: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
      <span className={`tag ${env.stale ? "tag-warn" : "tag-live"}`}>{env.stale ? "Stale" : "Live"}</span>
      <span>
        Source: {env.source} · fetched {new Date(env.fetchedAt).toLocaleTimeString()}
        {env.ageSeconds > 0 && ` (${env.ageSeconds}s ago)`}
      </span>
      <button type="button" onClick={onRefresh} className="link-u text-fg">
        Refresh
      </button>
      {env.warning && <span className="w-full text-brass">{env.warning}</span>}
    </div>
  );
}

function Failure({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="panel flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <p className="label text-rhumb">Data unavailable</p>
        <p className="mt-1 text-sm">{message}</p>
        <p className="mt-1 text-xs text-muted">Nothing is shown in its place: this map only draws numbers it actually received.</p>
      </div>
      <button type="button" onClick={onRetry} className="btn btn-ghost btn-sm">
        Retry
      </button>
    </div>
  );
}

function Compass({ points, focus, setFocus }: { points: AtlasPoint[]; focus: string | null; setFocus: (c: string | null) => void }) {
  const W = 760,
    H = 520,
    pad = 34;
  const xs = points.map((p) => stretch(p.change24h, CHANGE_SCALE));
  const ys = points.map((p) => stretch(p.fundingAnnual, FUNDING_SCALE));
  const xr = Math.max(1.5, ...xs.map(Math.abs)) * 1.08;
  const yr = Math.max(1.5, ...ys.map(Math.abs)) * 1.08;
  const X = (u: number) => W / 2 + (u / xr) * (W / 2 - pad);
  const Y = (v: number) => H / 2 - (v / yr) * (H / 2 - pad);
  const maxOi = Math.max(1, ...points.map((p) => p.oiUsd));
  const R = (oi: number) => 3 + 22 * Math.sqrt(oi / maxOi);
  const labelled = new Set([...points].sort((a, b) => b.oiUsd - a.oiUsd).slice(0, 14).map((p) => p.coin));
  const xTicks = [-0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2].filter((t) => Math.abs(stretch(t, CHANGE_SCALE)) < xr);
  const yTicks = [-1, -0.5, -0.2, 0, 0.2, 0.5, 1].filter((t) => Math.abs(stretch(t, FUNDING_SCALE)) < yr);
  const f = points.find((p) => p.coin === focus);
  const order = [...points].sort((a, b) => b.oiUsd - a.oiUsd);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Perpetual markets by 24h change and funding rate">
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={X(stretch(t, CHANGE_SCALE))} x2={X(stretch(t, CHANGE_SCALE))} y1={pad / 2} y2={H - pad / 2} stroke={t === 0 ? "var(--color-line)" : "var(--color-line-2)"} />
            <text x={X(stretch(t, CHANGE_SCALE)) + 3} y={H - 6} fontSize="10" className="num" fill="var(--color-muted)">
              {pct(t, 0)}
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={pad / 2} x2={W - pad / 2} y1={Y(stretch(t, FUNDING_SCALE))} y2={Y(stretch(t, FUNDING_SCALE))} stroke={t === 0 ? "var(--color-line)" : "var(--color-line-2)"} />
            <text x={4} y={Y(stretch(t, FUNDING_SCALE)) - 3} fontSize="10" className="num" fill="var(--color-muted)">
              {pct(t, 0)}
            </text>
          </g>
        ))}
        {(["NE", "NW", "SE", "SW"] as Quarter[]).map((q) => (
          <text
            key={q}
            x={q.endsWith("E") ? W - pad : pad + 22}
            y={q.startsWith("N") ? pad + 6 : H - pad - 8}
            textAnchor={q.endsWith("E") ? "end" : "start"}
            className="display"
            fontSize="22"
            fill={QCOLOR[q]}
            opacity="0.55"
          >
            {q}
          </text>
        ))}
        {order.map((p) => {
          const cx = X(stretch(p.change24h, CHANGE_SCALE));
          const cy = Y(stretch(p.fundingAnnual, FUNDING_SCALE));
          const on = focus === p.coin;
          return (
            <g
              key={p.coin}
              tabIndex={0}
              role="button"
              aria-label={`${p.coin}: ${pct(p.change24h)} today, funding ${pct(p.fundingAnnual, 1)} a year, open interest ${usd(p.oiUsd)}`}
              onMouseEnter={() => setFocus(p.coin)}
              onFocus={() => setFocus(p.coin)}
              onMouseLeave={() => setFocus(null)}
              onBlur={() => setFocus(null)}
              className="cursor-pointer outline-none"
            >
              <circle cx={cx} cy={cy} r={R(p.oiUsd)} fill={QCOLOR[p.quarter]} fillOpacity={on ? 0.55 : 0.18} stroke={QCOLOR[p.quarter]} strokeWidth={on ? 2 : 1} />
              {(labelled.has(p.coin) || on) && (
                <text x={cx} y={cy - R(p.oiUsd) - 4} textAnchor="middle" fontSize="11" className="num" fill="var(--color-fg)">
                  {p.coin}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-muted">
        <span>← price down · 24h change · price up →</span>
        <span>↑ longs pay · annualised funding · shorts pay ↓ · bubble area ∝ open interest · axes asinh-stretched</span>
      </div>
      {f && (
        <div className="panel pointer-events-none absolute right-3 top-3 w-60 p-3 text-xs shadow-lg" aria-live="polite">
          <p className="display text-lg">{f.coin}</p>
          <dl className="num mt-2 grid grid-cols-2 gap-y-1">
            <dt className="text-muted">24h</dt>
            <dd className={f.change24h >= 0 ? "text-teal" : "text-rhumb"}>{pct(f.change24h)}</dd>
            <dt className="text-muted">Funding / yr</dt>
            <dd>{pct(f.fundingAnnual, 1)}</dd>
            <dt className="text-muted">Open interest</dt>
            <dd>{usd(f.oiUsd)}</dd>
            <dt className="text-muted">24h volume</dt>
            <dd>{usd(f.volumeUsd)}</dd>
            <dt className="text-muted">Mark vs oracle</dt>
            <dd>{pct(f.basis, 3)}</dd>
          </dl>
          <p className="mt-2 text-muted">{QUARTERS[f.quarter].reading}</p>
        </div>
      )}
    </div>
  );
}

type SortKey = "volumeUsd" | "oiUsd" | "change24h" | "fundingAnnual" | "extremity";

function MarketTable({ points }: { points: AtlasPoint[] }) {
  const [key, setKey] = useState<SortKey>("volumeUsd");
  const [q, setQ] = useState<Quarter | "all">("all");
  const rows = useMemo(
    () => points.filter((p) => q === "all" || p.quarter === q).sort((a, b) => (key === "change24h" || key === "fundingAnnual" ? Math.abs(b[key]) - Math.abs(a[key]) : b[key] - a[key])).slice(0, 30),
    [points, key, q],
  );
  const cols: [SortKey, string][] = [
    ["change24h", "24h"],
    ["fundingAnnual", "Funding / yr"],
    ["oiUsd", "Open interest"],
    ["volumeUsd", "24h volume"],
    ["extremity", "Extremity"],
  ];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(["all", "NE", "NW", "SE", "SW"] as const).map((x) => (
          <button key={x} type="button" onClick={() => setQ(x)} className={`btn btn-sm ${q === x ? "btn-primary" : "btn-ghost"}`} aria-pressed={q === x}>
            {x === "all" ? "All quarters" : x}
          </button>
        ))}
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="label border-b border-line text-left">
              <th className="py-2 pr-4 font-normal">Market</th>
              <th className="py-2 pr-4 font-normal">Quarter</th>
              {cols.map(([k, l]) => (
                <th key={k} className="py-2 pr-4 font-normal" aria-sort={key === k ? "descending" : undefined}>
                  <button type="button" onClick={() => setKey(k)} className={key === k ? "text-fg" : "hover:text-fg"}>
                    {l} {key === k && "↓"}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="num">
            {rows.map((p) => (
              <tr key={p.coin} className="border-b border-line-2">
                <td className="py-2 pr-4 text-fg">{p.coin}</td>
                <td className="py-2 pr-4" style={{ color: QCOLOR[p.quarter] }}>
                  {p.quarter}
                </td>
                <td className={`py-2 pr-4 ${p.change24h >= 0 ? "text-teal" : "text-rhumb"}`}>{pct(p.change24h)}</td>
                <td className="py-2 pr-4">{pct(p.fundingAnnual, 1)}</td>
                <td className="py-2 pr-4">{usd(p.oiUsd)}</td>
                <td className="py-2 pr-4">{usd(p.volumeUsd)}</td>
                <td className="py-2 pr-4 text-muted">{p.extremity.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProjectionMap({ proj }: { proj: Projection & { days: number } }) {
  const [focus, setFocus] = useState<string | null>(null);
  const W = 760,
    H = 460,
    pad = 40;
  const xs = proj.nodes.map((n) => n.x);
  const ys = proj.nodes.map((n) => n.y);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const k = Math.min(W - 2 * pad, H - 2 * pad) / span;
  const X = (x: number) => W / 2 + (x - cx) * k;
  const Y = (y: number) => H / 2 - (y - cy) * k;
  const idx = new Map(proj.ids.map((id, i) => [id, i]));
  const edges: [number, number, number][] = [];
  for (let i = 0; i < proj.ids.length; i++) for (let j = i + 1; j < proj.ids.length; j++) if (proj.correlation[i][j] >= 0.75) edges.push([i, j, proj.correlation[i][j]]);
  const fi = focus ? idx.get(focus) : undefined;
  const clusters = Array.from(new Set(proj.nodes.map((n) => n.cluster))).sort();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Assets placed by co-movement of daily returns">
          <rect x={0.5} y={0.5} width={W - 1} height={H - 1} fill="none" stroke="var(--color-line-2)" />
          {edges.map(([i, j, r]) => {
            const a = proj.nodes[i],
              b = proj.nodes[j];
            const hot = fi !== undefined && (i === fi || j === fi);
            return <line key={`${i}-${j}`} x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={hot ? "var(--color-fg)" : "var(--color-line)"} strokeOpacity={hot ? 0.8 : (r - 0.7) * 2} />;
          })}
          {proj.nodes.map((n, i) => {
            const dim = fi !== undefined && i !== fi && proj.correlation[fi][i] < 0.75;
            return (
              <g
                key={n.id}
                tabIndex={0}
                role="button"
                aria-label={`${n.id}, group ${n.cluster + 1}, most correlated with ${n.nearest?.id} at ${n.nearest?.rho.toFixed(2)}`}
                onMouseEnter={() => setFocus(n.id)}
                onFocus={() => setFocus(n.id)}
                onMouseLeave={() => setFocus(null)}
                onBlur={() => setFocus(null)}
                className="cursor-pointer outline-none"
                opacity={dim ? 0.3 : 1}
              >
                <circle cx={X(n.x)} cy={Y(n.y)} r={5 + Math.min(10, n.vol * 6)} fill={CLUSTER[n.cluster % CLUSTER.length]} fillOpacity="0.25" stroke={CLUSTER[n.cluster % CLUSTER.length]} />
                <text x={X(n.x) + 9 + Math.min(10, n.vol * 6)} y={Y(n.y) + 4} fontSize="11" className="num" fill="var(--color-fg)">
                  {n.id}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="mt-2 text-[11px] text-muted">
          Distance on the map ≈ √(2(1 − ρ)). Lines join pairs with ρ ≥ 0.75. Dot size grows with annualised volatility. The axes have no units: only
          distances mean anything, as on any projection.
        </p>
      </div>
      <aside className="space-y-4 text-sm">
        <dl className="grid grid-cols-2 gap-px border border-line bg-line">
          {[
            ["Assets", String(proj.nodes.length)],
            ["Daily returns", String(proj.observations)],
            ["Axis 1 explains", pctAbs(proj.explained[0])],
            ["Axis 2 explains", pctAbs(proj.explained[1])],
          ].map(([k, v]) => (
            <div key={k} className="bg-sea p-3">
              <dt className="label">{k}</dt>
              <dd className="num mt-1">{v}</dd>
            </div>
          ))}
        </dl>
        {focus && fi !== undefined ? (
          <div className="panel p-3">
            <p className="display text-lg">{focus}</p>
            <p className="num mt-1 text-xs text-muted">Volatility {pctAbs(proj.nodes[fi].vol, 0)} / yr</p>
            <p className="label mt-3">Moves most with</p>
            <ul className="num mt-1 space-y-0.5 text-xs">
              {proj.ids
                .map((id, j) => ({ id, r: proj.correlation[fi][j] }))
                .filter((x) => x.id !== focus)
                .sort((a, b) => b.r - a.r)
                .slice(0, 5)
                .map((x) => (
                  <li key={x.id} className="flex justify-between">
                    <span>{x.id}</span>
                    <span>ρ {x.r.toFixed(2)}</span>
                  </li>
                ))}
            </ul>
          </div>
        ) : (
          <div>
            <p className="label">Groups (average linkage)</p>
            <ul className="mt-2 space-y-2">
              {clusters.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="mt-1.5 h-2 w-2 shrink-0" style={{ background: CLUSTER[c % CLUSTER.length] }} aria-hidden />
                  <span className="num text-xs leading-relaxed">
                    {proj.nodes
                      .filter((n) => n.cluster === c)
                      .map((n) => n.id)
                      .join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}

export function AtlasView() {
  const snap = useEndpoint<AtlasSummary>("/api/atlas/snapshot", 60_000);
  const proj = useEndpoint<Projection & { days: number }>("/api/atlas/projection?n=20&days=90", 10 * 60_000);
  const [focus, setFocus] = useState<string | null>(null);

  return (
    <div className="space-y-16">
      <section>
        {snap.s.state === "loading" && <p className="panel p-5 text-sm text-muted">Taking a fix on Hyperliquid…</p>}
        {snap.s.state === "error" && <Failure message={snap.s.message} onRetry={snap.reload} />}
        {snap.s.state === "ok" && (
          <>
            <Provenance env={snap.s.env} onRefresh={snap.reload} />
            <div className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Markets mapped", String(snap.s.env.data.points.length), "with ≥ $100K 24h volume"],
                ["Breadth", pctAbs(snap.s.env.data.breadth, 0), "of markets up on the day"],
                ["OI-weighted funding", pct(snap.s.env.data.weightedFunding, 1), "annualised"],
                ["Open interest", usd(snap.s.env.data.totalOi), `${usd(snap.s.env.data.totalVolume)} traded in 24h`],
              ].map(([k, v, s]) => (
                <div key={k} className="bg-sea p-4">
                  <p className="label">{k}</p>
                  <p className="num mt-2 text-2xl">{v}</p>
                  <p className="mt-1 text-xs text-muted">{s}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
              <div className="panel p-3 md:p-5">
                <Compass points={snap.s.env.data.points} focus={focus} setFocus={setFocus} />
              </div>
              <ul className="space-y-px">
                {(["NE", "NW", "SE", "SW"] as Quarter[]).map((q) => (
                  <li key={q} className="border-t border-line py-4">
                    <div className="flex items-baseline justify-between">
                      <span className="display text-xl" style={{ color: QCOLOR[q] }}>
                        {q} · {QUARTERS[q].name}
                      </span>
                      <span className="num text-xs text-muted">{snap.s.state === "ok" && snap.s.env.data.counts[q]} mkts</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{QUARTERS[q].reading}</p>
                    <div className="mt-2 h-1 bg-line-2">
                      <div className="h-1" style={{ width: `${(snap.s.state === "ok" ? snap.s.env.data.oiShare[q] : 0) * 100}%`, background: QCOLOR[q] }} />
                    </div>
                    <p className="num mt-1 text-[11px] text-muted">{snap.s.state === "ok" && pctAbs(snap.s.env.data.oiShare[q])} of open interest</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-10">
              <h2 className="display text-2xl">Markets</h2>
              <p className="mt-1 text-sm text-muted">Top 30 by the chosen column. 24h and funding sort by size of the move, either direction.</p>
              <div className="mt-4">
                <MarketTable points={snap.s.env.data.points} />
              </div>
            </div>
          </>
        )}
      </section>

      <section id="projection" className="scroll-mt-20 border-t border-line pt-12">
        <p className="label">Instrument II</p>
        <h2 className="display mt-2 text-4xl font-light">Projection</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          The 20 most traded perpetuals, placed so that assets whose daily returns move together sit close together. Built from{" "}
          {proj.s.state === "ok" ? proj.s.env.data.days : 90} days of closed daily candles, refreshed every 10 minutes.
        </p>
        <div className="mt-6">
          {proj.s.state === "loading" && <p className="panel p-5 text-sm text-muted">Fetching daily candles and projecting… this takes a few seconds on first load.</p>}
          {proj.s.state === "error" && <Failure message={proj.s.message} onRetry={proj.reload} />}
          {proj.s.state === "ok" && (
            <>
              <Provenance env={proj.s.env} onRefresh={proj.reload} />
              <div className="panel mt-4 p-3 md:p-5">
                <ProjectionMap proj={proj.s.env.data} />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

