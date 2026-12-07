"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tex } from "@/components/Tex";
import type { GbmResult } from "@/lib/engines/gbm";
import { fmt } from "@/lib/format";
import { allErrors, probabilitySchema } from "@/lib/schemas";
import { useCompute } from "@/lib/useCompute";
import { useSettings } from "@/lib/useSettings";
import { chartTheme, niceTicks, tooltipStyle, useWidth } from "./charts";
import { Assumptions, Empty, ErrorBanner, Loading, Metric, MetricGrid, NumberField, Panel, parseForm, Provenance, toForm, WorkspaceHeader, WorkspaceToolbar } from "./ui";

type FormKeys = "s0" | "mu" | "sigma" | "horizon" | "paths" | "steps" | "confidence" | "seed";
type Form = Record<FormKeys, string>;

const DEFAULTS = { s0: 100, mu: 8, sigma: 60, horizon: 1, paths: 10000, steps: 128, confidence: 90, seed: 20260101 };

const SCENARIOS: { id: string; label: string; v: Partial<typeof DEFAULTS> }[] = [
  { id: "base", label: "Base", v: { mu: 8, sigma: 60 } },
  { id: "calm", label: "Low volatility", v: { mu: 5, sigma: 30 } },
  { id: "stress", label: "High volatility", v: { mu: 0, sigma: 110 } },
  { id: "bear", label: "Negative drift", v: { mu: -40, sigma: 80 } },
];

function toParams(n: Record<FormKeys, number>) {
  return { s0: n.s0, mu: n.mu / 100, sigma: n.sigma / 100, horizon: n.horizon, paths: n.paths, steps: n.steps, confidence: n.confidence / 100, seed: n.seed };
}

export default function ProbabilityWorkspace() {
  const settings = useSettings();
  const [form, setForm] = useState<Form>(() => toForm(DEFAULTS));
  const { run, result, loading, error, elapsed, mode } = useCompute("gbm");

  useEffect(() => {
    setForm((f) => (f.seed === String(DEFAULTS.seed) ? { ...f, seed: String(settings.defaultSeed) } : f));
  }, [settings.defaultSeed]);

  const parsed = useMemo(() => probabilitySchema.safeParse(toParams(parseForm(form))), [form]);
  const fieldErrors = useMemo(() => {
    if (parsed.success) return {} as Partial<Record<FormKeys, string>>;
    const out: Partial<Record<FormKeys, string>> = {};
    for (const i of parsed.error.issues) {
      const k = i.path[0] as FormKeys;
      if (!out[k]) out[k] = i.message;
    }
    return out;
  }, [parsed]);

  useEffect(() => {
    if (!parsed.success) return;
    const t = setTimeout(() => run({ ...parsed.data, samplePaths: 40 }), 300);
    return () => clearTimeout(t);
  }, [parsed, run]);

  const set = (k: FormKeys) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const d = settings.decimals;
  const r = result as GbmResult | null;

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="PRB · Probability Engine"
        title="Probability workspace"
        description="Geometric Brownian motion with exact log-normal transitions. Trajectories, pointwise confidence bands and the terminal price distribution, with analytic cross-checks."
        right={
          <WorkspaceToolbar
            workspace="probability"
            params={form}
            onLoad={(p) => setForm({ ...toForm(DEFAULTS), ...p })}
            onReset={() => setForm(toForm({ ...DEFAULTS, seed: settings.defaultSeed }))}
            canExport={!!r}
            exports={{
              csv: () => ({ name: "probability-bands", rows: r!.bands.map((b) => ({ t: b.t, lower: b.lo, p25: b.p25, median: b.p50, p75: b.p75, upper: b.hi })) }),
              json: () => ({ name: "probability", data: { model: "GBM", inputs: r!.params, terminal: r!.terminal, analytic: r!.analytic, standardError: r!.standardError, bands: r!.bands, histogram: r!.histogram } }),
            }}
          />
        }
      />

      <div className="grid gap-5 2xl:grid-cols-[300px_1fr] xl:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <Panel title="Parameters" code="IN" actions={<Provenance kind="user" />}>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
              <NumberField label="Initial price S₀" value={form.s0} onChange={set("s0")} error={fieldErrors.s0} />
              <NumberField label="Expected return μ" unit="% / yr" value={form.mu} onChange={set("mu")} error={fieldErrors.mu} />
              <NumberField label="Volatility σ" unit="% / yr" value={form.sigma} onChange={set("sigma")} error={fieldErrors.sigma} />
              <NumberField label="Horizon T" unit="years" value={form.horizon} onChange={set("horizon")} error={fieldErrors.horizon} />
              <NumberField label="Computational paths" value={form.paths} step={1000} onChange={set("paths")} error={fieldErrors.paths} hint="100 – 50,000" />
              <NumberField label="Time steps" value={form.steps} step={1} onChange={set("steps")} error={fieldErrors.steps} />
              <NumberField label="Confidence band" unit="%" value={form.confidence} onChange={set("confidence")} error={fieldErrors.confidence} />
              <div>
                <NumberField label="Seed" value={form.seed} step={1} onChange={set("seed")} error={fieldErrors.seed} />
                <button type="button" className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted hover:text-accent" onClick={() => set("seed")(String(Math.floor(Math.random() * 4294967295)))}>
                  ↻ new random seed
                </button>
              </div>
            </div>
          </Panel>
          <Panel title="Scenarios" code="SC">
            <div className="grid grid-cols-2 gap-2">
              {SCENARIOS.map((s) => (
                <button key={s.id} type="button" className="btn btn-ghost btn-sm justify-center" onClick={() => setForm((f) => ({ ...f, ...toForm(s.v as Record<string, number>) }))}>
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] leading-snug text-muted">Presets change μ and σ only. They are illustrative regimes, not calibrated to any asset.</p>
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          {!parsed.success && <ErrorBanner messages={allErrors(parsed.error)} />}
          {error && <ErrorBanner title="Computation error" messages={[error]} />}
          {!r && !error ? (
            loading || parsed.success ? (
              <Loading label="Computing paths" />
            ) : (
              <Empty title="No result">Correct the inputs to run the model.</Empty>
            )
          ) : r ? (
            <>
              <MetricGrid cols={6}>
                <Metric label="Median S(T)" value={fmt.num(r.terminal.median, d)} sub={`analytic ${fmt.num(r.analytic.median, d)}`} tone="accent" large />
                <Metric label="Mean S(T)" value={fmt.num(r.terminal.mean, d)} sub={`± ${fmt.num(1.96 * r.standardError, d)} (95% MC)`} large />
                <Metric label={`${Math.round(r.params.confidence * 100)}% interval`} value={`${fmt.num(r.terminal.ciLow, 1)} – ${fmt.num(r.terminal.ciHigh, 1)}`} sub={`analytic ${fmt.num(r.analytic.ciLow, 1)} – ${fmt.num(r.analytic.ciHigh, 1)}`} />
                <Metric label="P(S(T) < S₀)" value={fmt.pct(r.terminal.probBelowStart, d)} sub={`analytic ${fmt.pct(r.analytic.probBelowStart, d)}`} tone="warn" />
                <Metric label="P(loss > 20%)" value={fmt.pct(r.terminal.probDrawdown20, d)} sub="terminal, not path" tone="danger" />
                <Metric label="VaR / ES 95%" value={`${fmt.pct(r.terminal.var95, 1)} / ${fmt.pct(r.terminal.es95, 1)}`} sub="of S₀ at horizon" tone="danger" />
              </MetricGrid>

              <Panel
                title="Probability trajectories"
                code="F1"
                actions={
                  <>
                    {loading && <Loading label="Updating" />}
                    <span className="num text-[10.5px] text-muted">
                      {r.params.paths.toLocaleString()} paths · {elapsed ? `${elapsed.toFixed(0)} ms` : ""} · {mode === "worker" ? "web worker" : "main thread"}
                    </span>
                  </>
                }
              >
                <FanChart r={r} />
              </Panel>

              <Panel title="Terminal price distribution" code="F2">
                <Distribution r={r} />
              </Panel>
            </>
          ) : null}

          <Assumptions
            items={[
              <span key="1">
                Prices follow <Tex>{"dS_t = \\mu S_t dt + \\sigma S_t dW_t"}</Tex> with constant μ and σ.
              </span>,
              <span key="2">
                Exact transition <Tex>{"S_{t+\\Delta t} = S_t e^{(\\mu-\\sigma^2/2)\\Delta t + \\sigma\\sqrt{\\Delta t}Z}"}</Tex>; no discretisation bias in the terminal law.
              </span>,
              "Bands are pointwise quantiles across paths at each time step, not a band any single path stays within.",
              "Log returns are normal: real digital-asset returns have fatter tails, so downside figures here are likely understated.",
              "Mean has Monte Carlo error shown as ±1.96·SE; analytic values are exact under the model.",
              "Outputs describe the model, not a forecast of any asset.",
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function FanChart({ r }: { r: GbmResult }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = 340;
  const pad = { l: 56, r: 16, t: 12, b: 30 };
  const [hover, setHover] = useState<number | null>(null);
  const yMax = Math.max(...r.bands.map((b) => b.hi)) * 1.05;
  const yMin = Math.max(0, Math.min(...r.bands.map((b) => b.lo)) * 0.9);
  const T = r.params.horizon;
  const X = (t: number) => pad.l + (t / T) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const clampY = (v: number) => Math.max(pad.t - 4, Math.min(H - pad.b + 4, Y(v)));
  const band = (lo: "lo" | "p25", hi: "hi" | "p75") =>
    `M${r.bands.map((b) => `${X(b.t).toFixed(1)},${Y(b[hi]).toFixed(1)}`).join("L")}L${[...r.bands]
      .reverse()
      .map((b) => `${X(b.t).toFixed(1)},${Y(b[lo]).toFixed(1)}`)
      .join("L")}Z`;
  const yt = niceTicks(yMin, yMax, 6);
  const xt = niceTicks(0, T, 6);
  const hb = hover !== null ? r.bands[hover] : null;

  return (
    <div ref={ref} className="relative">
      <svg
        width={W}
        height={H}
        role="img"
        aria-label={`Fan chart: ${r.params.paths} geometric Brownian motion paths with confidence bands and median.`}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const t = ((e.clientX - rect.left - pad.l) / (W - pad.l - pad.r)) * T;
          if (t < 0 || t > T) return setHover(null);
          setHover(Math.round((t / T) * (r.bands.length - 1)));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <clipPath id="fan-clip">
            <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} />
          </clipPath>
        </defs>
        {yt.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} stroke={chartTheme.grid} />
            <text x={pad.l - 8} y={Y(v) + 3} textAnchor="end" {...chartTheme.tick}>
              {fmt.compact(v)}
            </text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={t} x={X(t)} y={H - 10} textAnchor="middle" {...chartTheme.tick}>
            {t}y
          </text>
        ))}
        <g clipPath="url(#fan-clip)">
          {r.samples.map((s, i) => (
            <polyline key={i} points={s.map((v, k) => `${X(r.times[k]).toFixed(1)},${clampY(v).toFixed(1)}`).join(" ")} fill="none" stroke="#E9EAE0" strokeOpacity={0.1} strokeWidth={0.8} />
          ))}
          <path d={band("lo", "hi")} fill={chartTheme.accent} fillOpacity={0.07} stroke={chartTheme.accent} strokeOpacity={0.45} strokeDasharray="3 3" strokeWidth={0.8} />
          <path d={band("p25", "p75")} fill={chartTheme.accent} fillOpacity={0.1} />
          <polyline points={r.bands.map((b) => `${X(b.t).toFixed(1)},${Y(b.p50).toFixed(1)}`).join(" ")} fill="none" stroke={chartTheme.accent} strokeWidth={1.5} />
          <line x1={pad.l} x2={W - pad.r} y1={Y(r.params.s0)} y2={Y(r.params.s0)} stroke={chartTheme.muted} strokeDasharray="1 3" />
        </g>
        <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke={chartTheme.axis} />
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={chartTheme.axis} />
        {hb && (
          <g>
            <line x1={X(hb.t)} x2={X(hb.t)} y1={pad.t} y2={H - pad.b} stroke={chartTheme.accent} strokeOpacity={0.5} strokeDasharray="2 3" />
            {[hb.lo, hb.p50, hb.hi].map((v, i) => (
              <rect key={i} x={X(hb.t) - 2.5} y={Y(v) - 2.5} width={5} height={5} fill={chartTheme.accent} />
            ))}
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute left-[64px] top-2 flex flex-wrap gap-x-4 gap-y-1 bg-ink/80 px-2 py-1">
        {hb ? (
          <span className="num text-[11px] text-fg">
            t={hb.t.toFixed(3)}y · lower {fmt.num(hb.lo, 2)} · median {fmt.num(hb.p50, 2)} · upper {fmt.num(hb.hi, 2)}
          </span>
        ) : (
          <>
            <span className="num text-[10.5px] text-muted">
              <span className="text-accent">━</span> median
            </span>
            <span className="num text-[10.5px] text-muted">▒ 25–75%</span>
            <span className="num text-[10.5px] text-muted">┄ {Math.round(r.params.confidence * 100)}% band</span>
            <span className="num text-[10.5px] text-muted">┈ S₀</span>
            <span className="num text-[10.5px] text-muted">{r.samples.length} sample paths shown</span>
          </>
        )}
      </div>
    </div>
  );
}

function Distribution({ r }: { r: GbmResult }) {
  const { mu, sigma, horizon, s0 } = r.params;
  const m = Math.log(s0) + (mu - 0.5 * sigma * sigma) * horizon;
  const s = sigma * Math.sqrt(horizon);
  const data = r.histogram.map((b) => ({
    x: b.mid,
    density: b.density,
    analytic: s > 0 ? Math.exp(-((Math.log(b.mid) - m) ** 2) / (2 * s * s)) / (b.mid * s * Math.sqrt(2 * Math.PI)) : 0,
  }));
  return (
    <div className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 260 }}>
        <ComposedChart data={data} margin={{ top: 20, right: 16, bottom: 4, left: 16 }} barCategoryGap={1}>
          <CartesianGrid stroke={chartTheme.grid} vertical={false} />
          <XAxis dataKey="x" type="number" domain={[data[0]?.x ?? 0, data[data.length - 1]?.x ?? 1]} ticks={niceTicks(data[0]?.x ?? 0, data[data.length - 1]?.x ?? 1, 6)} tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => fmt.compact(v)} allowDataOverflow />
          <YAxis hide />
          <Tooltip {...tooltipStyle} labelFormatter={(v) => `S(T) ≈ ${fmt.num(Number(v), 2)}`} formatter={(v, n) => [Number(v).toExponential(3), n === "density" ? "empirical density" : "log-normal density"]} />
          <Bar dataKey="density" fill={chartTheme.fg} fillOpacity={0.28} isAnimationActive={false} />
          <Line dataKey="analytic" stroke={chartTheme.accent} dot={false} strokeWidth={1.4} isAnimationActive={false} />
          <ReferenceLine x={s0} stroke={chartTheme.muted} strokeDasharray="2 3" label={{ value: "S₀", fill: chartTheme.muted, fontSize: 10, position: "top" }} />
          <ReferenceLine x={r.terminal.median} stroke={chartTheme.accent} label={{ value: "median", fill: chartTheme.accent, fontSize: 10, position: "top" }} />
          <ReferenceLine x={r.terminal.ciLow} stroke={chartTheme.danger} strokeDasharray="3 3" />
          <ReferenceLine x={r.terminal.ciHigh} stroke={chartTheme.danger} strokeDasharray="3 3" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
