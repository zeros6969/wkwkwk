"use client";

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tex } from "@/components/Tex";
import { analyzeAmm, type SwapResult, type TradeDirection } from "@/lib/engines/amm";
import { fmt } from "@/lib/format";
import { allErrors, liquiditySchema } from "@/lib/schemas";
import { useSettings } from "@/lib/useSettings";
import { chartTheme, tooltipStyle } from "./charts";
import { Assumptions, ErrorBanner, Metric, MetricGrid, NumberField, Panel, parseForm, Provenance, RangeField, SelectField, WorkspaceHeader, WorkspaceToolbar } from "./ui";

type NumKeys = "reserveBase" | "reserveQuote" | "tradeSize" | "fee";
interface State {
  form: Record<NumKeys, string>;
  withdrawal: number;
  direction: TradeDirection;
}
const DEFAULT: State = { form: { reserveBase: "2500", reserveQuote: "5000000", tradeSize: "50", fee: "0.3" }, withdrawal: 40, direction: "sellBase" };

export default function LiquidityWorkspace() {
  const { decimals: d } = useSettings();
  const [st, setSt] = useState<State>(DEFAULT);
  const n = parseForm(st.form);
  const input = { reserveBase: n.reserveBase, reserveQuote: n.reserveQuote, tradeSize: n.tradeSize, fee: n.fee / 100, withdrawal: st.withdrawal / 100, direction: st.direction };
  const parsed = liquiditySchema.safeParse(input);
  const res = useMemo(() => (parsed.success ? analyzeAmm(parsed.data) : null), [parsed.success, input.reserveBase, input.reserveQuote, input.tradeSize, input.fee, input.withdrawal, input.direction]);
  const setF = (k: NumKeys) => (v: string) => setSt((s) => ({ ...s, form: { ...s.form, [k]: v } }));
  const inUnit = st.direction === "sellBase" ? "base" : "quote";
  const outUnit = st.direction === "sellBase" ? "quote" : "base";
  const inReserve = st.direction === "sellBase" ? n.reserveBase : n.reserveQuote;

  const rows: [string, (s: SwapResult) => string, string?][] = [
    [`Execution output (${outUnit})`, (s) => fmt.num(s.amountOut, d)],
    ["Average execution price", (s) => fmt.num(s.executionPrice, d), "quote / base"],
    ["Spot price before", (s) => fmt.num(s.spotBefore, d)],
    ["Spot price after", (s) => fmt.num(s.spotAfter, d)],
    ["Price impact (ex-fee)", (s) => fmt.pct(s.priceImpact, d)],
    ["Fee cost", (s) => fmt.pct(s.feeCost, d)],
    ["Execution efficiency", (s) => fmt.pct(s.efficiency, d), "output ÷ frictionless output"],
    ["Marginal price displacement", (s) => fmt.signedPct(s.priceDisplacement, d)],
    ["Base reserve shift", (s) => fmt.signedPct(s.baseShift, d)],
    ["Quote reserve shift", (s) => fmt.signedPct(s.quoteShift, d)],
    ["Invariant k growth (fees)", (s) => fmt.signedPct(s.kAfter / s.kBefore - 1, 4)],
  ];

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="LIQ · Liquidity Intelligence"
        title="Liquidity workspace"
        description="Constant-product market maker (x·y = k). Execution output, price impact, depth and the effect of liquidity withdrawal on the same trade."
        right={
          <WorkspaceToolbar
            workspace="liquidity"
            params={st}
            onLoad={(p) => setSt({ ...DEFAULT, ...p, form: { ...DEFAULT.form, ...p.form } })}
            onReset={() => setSt(DEFAULT)}
            canExport={!!res}
            exports={{
              csv: () => ({ name: "liquidity-impact-curve", rows: res!.impactCurve.map((p) => ({ size_pct_of_reserve: p.sizePct, size: p.size, impact_baseline: p.baseline, impact_withdrawn: p.stressed })) }),
              json: () => ({ name: "liquidity", data: { model: "constant-product", inputs: parsed.success ? parsed.data : input, baseline: res!.baseline, withdrawn: res!.stressed, depth: res!.depth, impactCurve: res!.impactCurve } }),
            }}
          />
        }
      />
      <div className="grid gap-5 xl:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <Panel title="Pool & trade" code="IN" actions={<Provenance kind="illustrative" detail="Default reserves are round illustrative numbers, not a real pool." />}>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
              <NumberField label="Base reserve x" unit="units" value={st.form.reserveBase} onChange={setF("reserveBase")} />
              <NumberField label="Quote reserve y" unit="units" value={st.form.reserveQuote} onChange={setF("reserveQuote")} />
              <SelectField
                label="Direction"
                value={st.direction}
                onChange={(v) => setSt((s) => ({ ...s, direction: v }))}
                options={[
                  { value: "sellBase", label: "Sell base → receive quote" },
                  { value: "buyBase", label: "Sell quote → receive base" },
                ]}
              />
              <NumberField label="Trade size" unit={inUnit} value={st.form.tradeSize} onChange={setF("tradeSize")} hint={Number.isFinite(n.tradeSize / inReserve) ? `${fmt.pct(n.tradeSize / inReserve, 2)} of ${inUnit} reserve` : undefined} />
              <NumberField label="Trading fee" unit="%" value={st.form.fee} onChange={setF("fee")} />
              <div className="col-span-2 xl:col-span-1">
                <RangeField label="Liquidity withdrawal" value={st.withdrawal} min={0} max={95} step={1} onChange={(v) => setSt((s) => ({ ...s, withdrawal: v }))} format={(v) => `${v}%`} />
              </div>
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          {!parsed.success && <ErrorBanner messages={allErrors(parsed.error)} />}
          {res && (
            <>
              <MetricGrid cols={4}>
                <Metric label="Spot price" value={fmt.num(res.baseline.spotBefore, d)} sub="quote per base" large />
                <Metric label="Price impact · baseline" value={fmt.pct(res.baseline.priceImpact, d)} sub={`efficiency ${fmt.pct(res.baseline.efficiency, 2)}`} tone="accent" large />
                <Metric label={`Price impact · −${st.withdrawal}% liquidity`} value={fmt.pct(res.stressed.priceImpact, d)} sub={`efficiency ${fmt.pct(res.stressed.efficiency, 2)}`} tone="danger" large />
                <Metric label="Output lost to withdrawal" value={fmt.num(res.baseline.amountOut - res.stressed.amountOut, d)} sub={`${outUnit} · ${fmt.pct(1 - res.stressed.amountOut / res.baseline.amountOut, 2)}`} tone="warn" large />
              </MetricGrid>

              <div className="grid gap-5 2xl:grid-cols-2">
                <Panel title="Execution analysis" code="T1" bodyClass="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-line">
                          <th className="label px-3 py-2 font-normal">Metric</th>
                          <th className="label px-3 py-2 text-right font-normal">Baseline</th>
                          <th className="label px-3 py-2 text-right font-normal">Withdrawn −{st.withdrawal}%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(([label, f, note]) => (
                          <tr key={label} className="border-b border-line-2 last:border-0">
                            <td className="px-3 py-2 text-[#c3c7ba]">
                              {label}
                              {note && <span className="ml-2 text-[11px] text-muted">{note}</span>}
                            </td>
                            <td className="num px-3 py-2 text-right">{f(res.baseline)}</td>
                            <td className="num px-3 py-2 text-right text-warn">{f(res.stressed)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
                <div className="space-y-5">
                  <Panel title="Reserve imbalance" code="F1">
                    <ReserveBars s={res.baseline} label="Baseline" />
                    <div className="mt-4" />
                    <ReserveBars s={res.stressed} label={`Withdrawn −${st.withdrawal}%`} />
                  </Panel>
                  <Panel title="Depth · size to move price" code="T2" bodyClass="p-0">
                    <table className="w-full text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-line">
                          <th className="label px-3 py-2 font-normal">Price move</th>
                          <th className="label px-3 py-2 text-right font-normal">Baseline ({inUnit})</th>
                          <th className="label px-3 py-2 text-right font-normal">Withdrawn ({inUnit})</th>
                        </tr>
                      </thead>
                      <tbody>
                        {res.depth.map((r) => (
                          <tr key={r.move} className="border-b border-line-2 last:border-0">
                            <td className="num px-3 py-2">{fmt.pct(r.move, 1)}</td>
                            <td className="num px-3 py-2 text-right">{fmt.num(r.baseline, d)}</td>
                            <td className="num px-3 py-2 text-right text-warn">{fmt.num(r.stressed, d)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Panel>
                </div>
              </div>

              <Panel title="Market sensitivity · price impact vs trade size" code="F2">
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 280 }}>
                    <LineChart data={res.impactCurve} margin={{ top: 20, right: 16, bottom: 18, left: 4 }}>
                      <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                      <XAxis
                        dataKey="sizePct"
                        type="number"
                        domain={[0, 0.5]}
                        tick={chartTheme.tick}
                        stroke={chartTheme.axis}
                        tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                        label={{ value: `trade size, % of baseline ${inUnit} reserve`, position: "insideBottom", offset: -10, fill: chartTheme.muted, fontSize: 10 }}
                      />
                      <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                      <Tooltip {...tooltipStyle} labelFormatter={(v) => `size ${fmt.pct(Number(v), 1)} of reserve`} formatter={(v, name) => [fmt.pct(Number(v), 2), name === "baseline" ? "baseline" : "withdrawn"]} />
                      <Line dataKey="baseline" stroke={chartTheme.accent} dot={false} strokeWidth={1.5} isAnimationActive={false} />
                      <Line dataKey="stressed" stroke={chartTheme.warn} dot={false} strokeWidth={1.5} strokeDasharray="4 3" isAnimationActive={false} />
                      {Number.isFinite(n.tradeSize / inReserve) && n.tradeSize / inReserve <= 0.5 && <ReferenceLine x={n.tradeSize / inReserve} stroke={chartTheme.fg} strokeDasharray="2 3" label={{ value: "trade", fill: chartTheme.fg, fontSize: 10, position: "top" }} />}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </>
          )}
          <Assumptions
            items={[
              <span key="1">
                Invariant <Tex>{"x \\cdot y = k"}</Tex>; fee <Tex>{"f"}</Tex> charged on the input amount and retained in the pool.
              </span>,
              <span key="2">
                Output <Tex>{"\\Delta y = y\\,\\Delta x(1-f)/(x+\\Delta x(1-f))"}</Tex>. Impact excludes the fee; efficiency includes it.
              </span>,
              "Withdrawal removes the same fraction of both reserves, so price is unchanged but depth falls.",
              "No concentrated liquidity, routing, MEV, gas or oracle effects.",
              "Default reserves are illustrative round numbers, not a real pool.",
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function ReserveBars({ s, label }: { s: SwapResult; label: string }) {
  const maxB = Math.max(s.reservesBefore.base, s.reservesAfter.base);
  const maxQ = Math.max(s.reservesBefore.quote, s.reservesAfter.quote);
  const row = (name: string, before: number, after: number, max: number) => (
    <div className="grid grid-cols-[3.5rem_1fr_6.5rem] items-center gap-3">
      <span className="label">{name}</span>
      <div className="relative h-4">
        <div className="absolute inset-y-0 left-0 border border-line" style={{ width: `${(before / max) * 100}%` }} />
        <div className="absolute inset-y-[4px] left-0 bg-accent/70" style={{ width: `${(after / max) * 100}%` }} />
      </div>
      <span className={`num text-right text-[11.5px] ${after >= before ? "text-accent" : "text-danger"}`}>{fmt.signedPct(after / before - 1, 2)}</span>
    </div>
  );
  return (
    <div>
      <div className="label mb-2 text-fg">{label}</div>
      <div className="space-y-2">
        {row("Base", s.reservesBefore.base, s.reservesAfter.base, maxB)}
        {row("Quote", s.reservesBefore.quote, s.reservesAfter.quote, maxQ)}
      </div>
      <div className="mt-2 text-[11px] text-muted">outline = before · fill = after trade</div>
    </div>
  );
}
