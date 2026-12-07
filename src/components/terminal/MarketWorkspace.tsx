"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { alignedCorrelation, annualiseHourlyFunding, bookImbalance, logReturns, periodReturn, rollingVol, volRegime } from "@/lib/engines/marketStats";
import { downloadCsv, downloadJson, stamp } from "@/lib/export";
import { fmt } from "@/lib/format";
import type { BookLevel, Candle, MarketEnvelope, PerpContext } from "@/lib/market/types";
import { useMarket, useNow, type FetchState } from "@/lib/useMarket";
import { useSettings } from "@/lib/useSettings";
import { chartTheme, divergingColor, tooltipStyle } from "./charts";
import { Empty, ErrorBanner, Loading, Metric, MetricGrid, Panel, Provenance, WorkspaceHeader } from "./ui";

type SortKey = "dayNtlVlm" | "oi" | "funding" | "change";
const PALETTE = ["#D2F5A3", "#E9EAE0", "#E8C37A", "#899486", "#E58A76", "#9FC6B8"];

function SourceBar<T>({ state, onReload, label }: { state: FetchState<T>; onReload: () => void; label: string }) {
  const now = useNow();
  const env: MarketEnvelope<T> | undefined = state.status === "ok" ? state.data : state.status === "loading" || state.status === "error" ? state.previous : undefined;
  const age = env && state.status === "ok" ? env.ageSeconds + Math.floor((now - state.receivedAt) / 1000) : null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {state.status === "ok" && <Provenance kind={env!.stale ? "stale" : "live"} detail={env!.endpoint} />}
      {state.status === "error" && <span className="tag tag-danger">✕ Unavailable</span>}
      {state.status === "loading" && <span className="tag">… Loading</span>}
      <span className="num text-[10.5px] text-muted">
        {label}
        {env ? ` · ${env.source} · fetched ${env.fetchedAt.slice(11, 19)} UTC` : ""}
        {age !== null ? ` · age ${age}s` : ""}
        {env?.cached ? " · server cache" : ""}
      </span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onReload} disabled={state.status === "loading"}>
        ↻ Refresh
      </button>
    </div>
  );
}

export default function MarketWorkspace() {
  const settings = useSettings();
  const snap = useMarket<PerpContext[]>(settings.liveData ? "/api/market/snapshot" : null);
  const [sort, setSort] = useState<SortKey>("dayNtlVlm");
  const [coins, setCoins] = useState<string[]>(["BTC", "ETH", "SOL"]);
  const [bookCoin, setBookCoin] = useState("BTC");
  const candlesUrl = settings.liveData && coins.length >= 1 ? `/api/market/candles?coins=${coins.join(",")}&days=180` : null;
  const candles = useMarket<Record<string, Candle[]>>(candlesUrl);
  const book = useMarket<{ time: number; bids: BookLevel[]; asks: BookLevel[] }>(settings.liveData && bookCoin ? `/api/market/book?coin=${bookCoin}` : null);

  const ctx = snap.state.status === "ok" ? snap.state.data.data : null;
  const rows = useMemo(() => {
    if (!ctx) return [];
    const val = (c: PerpContext) =>
      sort === "dayNtlVlm" ? c.dayNtlVlm : sort === "oi" ? c.openInterest * c.markPx : sort === "funding" ? Math.abs(c.funding) : Math.abs(c.prevDayPx > 0 ? c.markPx / c.prevDayPx - 1 : 0);
    return [...ctx].sort((a, b) => val(b) - val(a)).slice(0, 25);
  }, [ctx, sort]);

  const universe = useMemo(() => (ctx ? [...ctx].sort((a, b) => b.dayNtlVlm - a.dayNtlVlm).map((c) => c.coin) : []), [ctx]);

  const analytics = useMemo(() => {
    if (candles.state.status !== "ok") return null;
    const data = candles.state.data.data;
    const present = coins.filter((c) => data[c]?.length);
    if (!present.length) return null;
    const per = present.map((c) => {
      const closes = data[c].map((k) => k.c);
      const rets = logReturns(closes);
      const vol30 = rollingVol(rets, 30);
      return { coin: c, closes, rets, vol30, regime: volRegime(vol30), mom30: periodReturn(closes, 30), mom90: periodReturn(closes, 90), n: closes.length, times: data[c].map((k) => k.t) };
    });
    const corr = present.length > 1 ? alignedCorrelation(present.map((c) => data[c].map((k) => ({ t: k.t, c: k.c })))) : null;
    const len = Math.max(...per.map((p) => p.vol30.length));
    const volSeries = Array.from({ length: len }, (_, i) => {
      const row: Record<string, number | string | null> = {};
      for (const p of per) {
        const off = len - p.vol30.length;
        const v = i - off >= 0 ? p.vol30[i - off] : null;
        row[p.coin] = v;
        if (!row.t && i - off >= 0) row.t = new Date(p.times[i - off + 1]).toISOString().slice(5, 10);
      }
      return row;
    });
    return { per, corr, volSeries, present };
  }, [candles.state, coins]);

  const imb = useMemo(() => {
    if (book.state.status !== "ok") return null;
    const b = book.state.data.data;
    return [0.001, 0.005, 0.01].map((band) => ({ band, r: bookImbalance(b.bids, b.asks, band) }));
  }, [book.state]);

  const fundingData = useMemo(
    () =>
      ctx
        ? [...ctx]
            .sort((a, b) => b.openInterest * b.markPx - a.openInterest * a.markPx)
            .slice(0, 15)
            .map((c) => ({ coin: c.coin, apr: annualiseHourlyFunding(c.funding) }))
        : [],
    [ctx],
  );

  const toggleCoin = (c: string) => setCoins((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : cs.length >= 6 ? cs : [...cs, c]));

  if (!settings.liveData) {
    return (
      <div className="space-y-5">
        <WorkspaceHeader code="MKT · Market Intelligence" title="Market Intelligence" description="Live perpetual-futures data from public endpoints." />
        <Empty title="Live data disabled">
          Live market requests are turned off in{" "}
          <Link href="/terminal/settings" className="text-accent link-u">
            Settings
          </Link>
          . Nothing is shown in their place.
        </Empty>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="MKT · Market Intelligence"
        title="Market Intelligence"
        description="Funding, open interest, momentum, realised-volatility regimes, cross-asset correlation and order-book imbalance from Hyperliquid's public API. If a request fails, this page shows the failure — no substitute values."
        right={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!ctx}
              onClick={() =>
                downloadCsv(
                  `qorvant-market-snapshot-${stamp()}.csv`,
                  ctx!.map((c) => ({ coin: c.coin, mark: c.markPx, oracle: c.oraclePx, funding_hourly: c.funding, funding_apr: annualiseHourlyFunding(c.funding), open_interest: c.openInterest, oi_notional: c.openInterest * c.markPx, prev_day_px: c.prevDayPx, day_ntl_volume: c.dayNtlVlm, premium: c.premium })),
                )
              }
            >
              CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={!ctx}
              onClick={() => snap.state.status === "ok" && downloadJson(`qorvant-market-${stamp()}.json`, { snapshot: snap.state.data, candles: candles.state.status === "ok" ? candles.state.data : null, book: book.state.status === "ok" ? book.state.data : null })}
            >
              JSON
            </button>
          </div>
        }
      />

      <Panel title="Perpetual markets snapshot" code="T1" actions={<SourceBar state={snap.state} onReload={snap.reload} label="metaAndAssetCtxs" />} bodyClass="p-0">
        {snap.state.status === "loading" && !snap.state.previous && <div className="p-4"><Loading label="Requesting live data" /></div>}
        {snap.state.status === "error" && (
          <div className="p-4">
            <ErrorBanner title={`Live data unavailable${snap.state.httpStatus ? ` · HTTP ${snap.state.httpStatus}` : ""}`} messages={[snap.state.error, "No values are displayed in place of live data. Retry later or check the server's network access."]} />
          </div>
        )}
        {ctx && ctx.length === 0 && <div className="p-4"><Empty title="Empty response">The upstream returned no markets.</Empty></div>}
        {snap.state.status === "ok" && snap.state.data.warning && <p className="border-b border-warn/40 px-3 py-2 text-[12px] text-warn">{snap.state.data.warning}</p>}
        {ctx && ctx.length > 0 && (
          <>
            <MetricGrid cols={4}>
              <Metric label="Markets listed" value={String(ctx.length)} />
              <Metric label="24h notional volume" value={`$${fmt.compact(ctx.reduce((s, c) => s + c.dayNtlVlm, 0))}`} sub="sum across listed markets" />
              <Metric label="Open interest" value={`$${fmt.compact(ctx.reduce((s, c) => s + c.openInterest * c.markPx, 0))}`} sub="OI × mark price" />
              <Metric label="Positive funding" value={fmt.pct(ctx.filter((c) => c.funding > 0).length / ctx.length, 0)} sub="share of markets" />
            </MetricGrid>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className="label px-3 py-2 font-normal">Market</th>
                    <th className="label px-3 py-2 text-right font-normal">Mark</th>
                    {(
                      [
                        ["change", "24h Δ"],
                        ["funding", "Funding 1h / APR"],
                        ["oi", "Open interest"],
                        ["dayNtlVlm", "24h volume"],
                      ] as [SortKey, string][]
                    ).map(([k, l]) => (
                      <th key={k} className="label px-3 py-2 text-right font-normal">
                        <button type="button" className={`uppercase ${sort === k ? "text-accent" : "hover:text-fg"}`} aria-pressed={sort === k} onClick={() => setSort(k)}>
                          {l} {sort === k ? "↓" : ""}
                        </button>
                      </th>
                    ))}
                    <th className="label px-3 py-2 text-right font-normal">Premium</th>
                    <th className="label px-3 py-2 text-right font-normal">Analyse</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const ch = c.prevDayPx > 0 ? c.markPx / c.prevDayPx - 1 : NaN;
                    return (
                      <tr key={c.coin} className="border-b border-line-2 last:border-0 hover:bg-ink-2">
                        <td className="num px-3 py-1.5 text-fg">{c.coin}</td>
                        <td className="num px-3 py-1.5 text-right">{c.markPx < 1 ? c.markPx.toPrecision(4) : fmt.num(c.markPx, 2)}</td>
                        <td className={`num px-3 py-1.5 text-right ${ch >= 0 ? "text-accent" : "text-danger"}`}>{fmt.signedPct(ch, 2)}</td>
                        <td className="num px-3 py-1.5 text-right">
                          {fmt.pct(c.funding, 4)} <span className="text-muted">/ {fmt.pct(annualiseHourlyFunding(c.funding), 1)}</span>
                        </td>
                        <td className="num px-3 py-1.5 text-right">${fmt.compact(c.openInterest * c.markPx)}</td>
                        <td className="num px-3 py-1.5 text-right">${fmt.compact(c.dayNtlVlm)}</td>
                        <td className="num px-3 py-1.5 text-right text-muted">{c.premium === null ? "—" : fmt.pct(c.premium, 3)}</td>
                        <td className="px-3 py-1.5 text-right">
                          <button type="button" className={`num text-[11px] ${coins.includes(c.coin) ? "text-accent" : "text-muted hover:text-fg"}`} onClick={() => toggleCoin(c.coin)} aria-pressed={coins.includes(c.coin)}>
                            {coins.includes(c.coin) ? "● in set" : "+ add"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      {ctx && fundingData.length > 0 && (
        <Panel title="Funding rate analysis · annualised, top 15 by open interest" code="F1">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 240 }}>
              <BarChart data={fundingData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="coin" tick={chartTheme.tick} stroke={chartTheme.axis} interval={0} />
                <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                <Tooltip {...tooltipStyle} formatter={(v) => [fmt.pct(Number(v), 2), "funding APR (simple)"]} />
                <Bar dataKey="apr" isAnimationActive={false}>
                  {fundingData.map((d) => (
                    <Cell key={d.coin} fill={d.apr >= 0 ? chartTheme.accent : chartTheme.danger} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11.5px] text-muted">Hourly funding × 24 × 365, uncompounded. Positive: longs pay shorts.</p>
        </Panel>
      )}

      <Panel title="Cross-asset analysis · daily candles, 180 days" code="F2" actions={<SourceBar state={candles.state} onReload={candles.reload} label="candleSnapshot 1d" />}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="label mr-1">Set ({coins.length}/6):</span>
          {coins.map((c) => (
            <button key={c} type="button" className="tag tag-live hover:border-danger hover:text-danger" onClick={() => toggleCoin(c)} aria-label={`Remove ${c}`}>
              {c} ×
            </button>
          ))}
          {universe.length > 0 && (
            <select
              aria-label="Add market to analysis set"
              className="field h-7 w-36"
              value=""
              onChange={(e) => e.target.value && toggleCoin(e.target.value)}
              disabled={coins.length >= 6}
            >
              <option value="">+ add market</option>
              {universe
                .filter((c) => !coins.includes(c))
                .slice(0, 60)
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          )}
        </div>
        {coins.length === 0 && <Empty title="No markets selected">Add at least one market to compute regimes and correlation.</Empty>}
        {candles.state.status === "loading" && <Loading label="Requesting candles" />}
        {candles.state.status === "error" && <ErrorBanner title="Candle data unavailable" messages={[candles.state.error]} />}
        {analytics && (
          <div className="space-y-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-line">
                    {["Market", "Obs.", "30d momentum", "90d momentum", "30d realised vol", "Vol percentile", "Regime"].map((h) => (
                      <th key={h} className={`label px-3 py-2 font-normal ${h === "Market" ? "" : "text-right"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analytics.per.map((p) => (
                    <tr key={p.coin} className="border-b border-line-2 last:border-0">
                      <td className="num px-3 py-1.5">{p.coin}</td>
                      <td className="num px-3 py-1.5 text-right text-muted">{p.n}</td>
                      <td className="num px-3 py-1.5 text-right">{p.mom30 === null ? "—" : fmt.signedPct(p.mom30, 1)}</td>
                      <td className="num px-3 py-1.5 text-right">{p.mom90 === null ? "—" : fmt.signedPct(p.mom90, 1)}</td>
                      <td className="num px-3 py-1.5 text-right">{p.regime ? fmt.pct(p.regime.current, 1) : "—"}</td>
                      <td className="num px-3 py-1.5 text-right">{p.regime ? fmt.pct(p.regime.percentile, 0) : "—"}</td>
                      <td className="px-3 py-1.5 text-right">
                        {p.regime ? <span className={`tag ${p.regime.regime === "high" ? "tag-danger" : p.regime.regime === "low" ? "tag-live" : ""}`}>{p.regime.regime}</span> : <span className="text-muted">insufficient data</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-5 xl:grid-cols-[1fr_auto]">
              <div className="h-[240px] min-w-0">
                <div className="label mb-1">30-day rolling realised volatility (annualised)</div>
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 220 }}>
                  <LineChart data={analytics.volSeries} margin={{ top: 8, right: 12, bottom: 16, left: 4 }}>
                    <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="t" tick={chartTheme.tick} stroke={chartTheme.axis} minTickGap={40} />
                    <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                    <Tooltip {...tooltipStyle} formatter={(v, n) => [v === null ? "—" : fmt.pct(Number(v), 1), String(n)]} />
                    <Legend wrapperStyle={{ fontSize: 10, fontFamily: "IBM Plex Mono" }} />
                    {analytics.present.map((c, i) => (
                      <Line key={c} dataKey={c} stroke={PALETTE[i % PALETTE.length]} dot={false} strokeWidth={1.25} connectNulls={false} isAnimationActive={false} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {analytics.corr && (
                <div>
                  <div className="label mb-2">Correlation of daily log returns · n = {analytics.corr.observations}</div>
                  <table className="border-collapse text-[11px]">
                    <thead>
                      <tr>
                        <th />
                        {analytics.present.map((c) => (
                          <th key={c} className="num px-1 pb-1 font-normal text-muted">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.corr.matrix.map((row, i) => (
                        <tr key={i}>
                          <th className="num pr-2 text-right font-normal text-muted">{analytics.present[i]}</th>
                          {row.map((v, j) => (
                            <td key={j} className="num h-9 w-14 border border-line text-center" style={{ background: divergingColor(v), color: v > 0.6 ? "#101310" : "#E9EAE0" }}>
                              {Number.isFinite(v) ? v.toFixed(2) : "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Liquidity imbalance · L2 order book" code="F3" actions={<SourceBar state={book.state} onReload={book.reload} label="l2Book" />}>
        <div className="mb-3 flex items-center gap-2">
          <label htmlFor="book-coin" className="label">
            Market
          </label>
          <select id="book-coin" className="field h-7 w-36" value={bookCoin} onChange={(e) => setBookCoin(e.target.value)}>
            {(universe.length ? universe.slice(0, 60) : ["BTC", "ETH", "SOL"]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {book.state.status === "loading" && <Loading label="Requesting order book" />}
        {book.state.status === "error" && <ErrorBanner title="Order book unavailable" messages={[book.state.error]} />}
        {imb && imb[0].r && (
          <MetricGrid cols={4}>
            <Metric label="Mid · spread" value={fmt.num(imb[0].r.mid, imb[0].r.mid < 1 ? 5 : 2)} sub={`spread ${(imb[0].r.spread * 1e4).toFixed(2)} bp`} />
            {imb.map(({ band, r }) =>
              r ? (
                <Metric
                  key={band}
                  label={`Imbalance ±${(band * 100).toFixed(1)}%`}
                  value={fmt.signedPct(r.imbalance, 1)}
                  sub={`bid $${fmt.compact(r.bidDepth)} · ask $${fmt.compact(r.askDepth)}`}
                  tone={r.imbalance > 0.2 ? "accent" : r.imbalance < -0.2 ? "danger" : "default"}
                />
              ) : null,
            )}
          </MetricGrid>
        )}
        <p className="mt-2 text-[11.5px] text-muted">Imbalance = (bid − ask) / (bid + ask) notional within the band around mid. The public snapshot is truncated to the top levels, so wide bands may be incomplete.</p>
      </Panel>
    </div>
  );
}
