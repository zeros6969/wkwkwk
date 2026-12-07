"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from "recharts";
import { Tex } from "@/components/Tex";
import type { QuboResult } from "@/lib/engines/dispatch";
import { covarianceFromCorrelation, dot, matVec } from "@/lib/engines/linalg";
import type { OptimizationResult } from "@/lib/engines/optimize";
import { validateCorrelation } from "@/lib/engines/portfolio";
import { fmt } from "@/lib/format";
import { optimizationSchema } from "@/lib/schemas";
import { useCompute } from "@/lib/useCompute";
import { useSettings } from "@/lib/useSettings";
import { AssetTable, CorrelationEditor, resizeCorrelation, type AssetRow } from "./AssetEditor";
import { chartTheme, divergingColor, tooltipStyle } from "./charts";
import { Assumptions, Empty, ErrorBanner, Loading, Metric, MetricGrid, NumberField, Panel, Provenance, SelectField, WorkspaceHeader, WorkspaceToolbar } from "./ui";

type Objective = "minVariance" | "maxSharpe" | "targetReturn" | "utility";
interface OptAsset extends AssetRow {
  lo: string;
  hi: string;
}
interface State {
  assets: OptAsset[];
  correlation: number[][];
  objective: Objective;
  riskFree: string;
  targetReturn: string;
  riskAversion: string;
  quboK: string;
  quboLambda: string;
  seed: string;
}

const DEFAULT: State = {
  assets: [
    { name: "Asset A · large-cap", weight: "30", mu: "12", sigma: "55", lo: "5", hi: "60" },
    { name: "Asset B · smart-contract L1", weight: "25", mu: "15", sigma: "70", lo: "5", hi: "50" },
    { name: "Asset C · high-beta L1", weight: "15", mu: "20", sigma: "90", lo: "0", hi: "30" },
    { name: "Asset D · stable yield", weight: "10", mu: "5", sigma: "3", lo: "0", hi: "50" },
    { name: "Asset E · DeFi index", weight: "10", mu: "14", sigma: "85", lo: "0", hi: "25" },
    { name: "Asset F · staking derivative", weight: "10", mu: "10", sigma: "60", lo: "0", hi: "30" },
  ],
  correlation: [
    [1, 0.8, 0.7, 0.05, 0.65, 0.75],
    [0.8, 1, 0.75, 0.05, 0.75, 0.9],
    [0.7, 0.75, 1, 0.05, 0.7, 0.7],
    [0.05, 0.05, 0.05, 1, 0.05, 0.05],
    [0.65, 0.75, 0.7, 0.05, 1, 0.7],
    [0.75, 0.9, 0.7, 0.05, 0.7, 1],
  ],
  objective: "maxSharpe",
  riskFree: "4",
  targetReturn: "12",
  riskAversion: "3",
  quboK: "3",
  quboLambda: "2",
  seed: "20260101",
};

const OBJECTIVES: { value: Objective; label: string }[] = [
  { value: "maxSharpe", label: "Maximise Sharpe ratio" },
  { value: "minVariance", label: "Minimise variance" },
  { value: "targetReturn", label: "Minimise variance for target return" },
  { value: "utility", label: "Maximise utility μ − λ/2 σ²" },
];

export default function OptimizationWorkspace() {
  const { decimals: d } = useSettings();
  const [st, setSt] = useState<State>(DEFAULT);
  const opt = useCompute("optimize");
  const qubo = useCompute("qubo");

  const n = st.assets.length;
  const mu = st.assets.map((a) => Number(a.mu) / 100);
  const sigma = st.assets.map((a) => Number(a.sigma) / 100);
  const wCur = st.assets.map((a) => Number(a.weight) / 100);
  const raw = {
    objective: st.objective,
    riskFree: Number(st.riskFree) / 100,
    targetReturn: Number(st.targetReturn) / 100,
    riskAversion: Number(st.riskAversion),
    lo: st.assets.map((a) => Number(a.lo) / 100),
    hi: st.assets.map((a) => Number(a.hi) / 100),
    quboK: Number(st.quboK),
    quboLambda: Number(st.quboLambda),
    seed: Number(st.seed),
  };
  const key = JSON.stringify({ raw, mu, sigma, corr: st.correlation });
  const errors = useMemo(() => {
    const out: string[] = [];
    const p = optimizationSchema.safeParse(raw);
    if (!p.success) out.push(...p.error.issues.map((i) => i.message));
    if (mu.some((x) => !Number.isFinite(x))) out.push("Every expected return must be a number.");
    if (sigma.some((x) => !Number.isFinite(x) || x <= 0)) out.push("Every volatility must be positive.");
    if (st.assets.some((a) => !a.name.trim())) out.push("Every asset needs a name.");
    const ce = validateCorrelation(st.correlation);
    if (ce) out.push(ce);
    if (raw.quboK >= n) out.push("QUBO cardinality k must be smaller than the number of assets.");
    return [...new Set(out)];
  }, [key]);

  const cov = useMemo(() => (errors.length ? null : covarianceFromCorrelation(sigma, st.correlation)), [key, errors.length]);
  const optRun = opt.run;
  const quboRun = qubo.run;

  useEffect(() => {
    if (!cov) return;
    const t = setTimeout(
      () =>
        optRun({
          mu,
          cov,
          bounds: { lo: raw.lo, hi: raw.hi },
          riskFree: raw.riskFree,
          objective: raw.objective,
          targetReturn: raw.targetReturn,
          riskAversion: raw.riskAversion,
          frontierPoints: 40,
        }),
      300,
    );
    return () => clearTimeout(t);
  }, [cov, optRun]);

  useEffect(() => {
    if (!cov) return;
    const t = setTimeout(() => quboRun({ mu, sigma, correlation: st.correlation, k: raw.quboK, lambda: raw.quboLambda, seed: raw.seed }), 300);
    return () => clearTimeout(t);
  }, [cov, quboRun]);

  const r = opt.result as OptimizationResult | null;
  const q = qubo.result as QuboResult | null;
  const current = cov && wCur.every(Number.isFinite) ? { ret: dot(wCur, mu), vol: Math.sqrt(Math.max(0, dot(wCur, matVec(cov, wCur)))) } : null;
  const curSum = wCur.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  const sharpe = (ret: number, vol: number) => (vol > 0 ? (ret - raw.riskFree) / vol : NaN);
  const live = errors.length === 0;

  const addAsset = () =>
    setSt((s) => (s.assets.length >= 10 ? s : { ...s, assets: [...s.assets, { name: `Asset ${String.fromCharCode(65 + s.assets.length)}`, weight: "0", mu: "8", sigma: "50", lo: "0", hi: "100" }], correlation: resizeCorrelation(s.correlation, s.assets.length + 1) }));
  const removeAsset = () => setSt((s) => (s.assets.length <= 2 ? s : { ...s, assets: s.assets.slice(0, -1), correlation: resizeCorrelation(s.correlation, s.assets.length - 1) }));

  const frontierData = r ? r.frontier.map((p) => ({ vol: p.vol, frontier: p.ret })) : [];
  const assetPts = mu.map((m, i) => ({ vol: sigma[i], ret: m, name: st.assets[i].name }));
  const allocData = r ? st.assets.map((a, i) => ({ name: String.fromCharCode(65 + i), full: a.name, current: wCur[i], optimised: r.optimal.w[i] })) : [];

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="OPT · Quantum-inspired optimisation (classical compute)"
        title="Optimization workspace"
        description="Long-only mean–variance optimisation with per-asset bounds, solved by accelerated projected gradient; plus a cardinality-constrained selection written as a QUBO and solved by classical annealing."
        right={
          <WorkspaceToolbar
            workspace="optimization"
            params={st}
            onLoad={(p) => setSt({ ...DEFAULT, ...p })}
            onReset={() => setSt(DEFAULT)}
            canExport={!!r && live}
            exports={{
              csv: () => ({ name: "optimisation-weights", rows: st.assets.map((a, i) => ({ asset: a.name, mu: mu[i], sigma: sigma[i], min: raw.lo[i], max: raw.hi[i], current: wCur[i], optimised: r!.optimal.w[i], max_sharpe: r!.maxSharpe.w[i], min_variance: r!.minVariance.w[i] })) }),
              json: () => ({ name: "optimisation", data: { solver: "FISTA projected gradient (classical)", inputs: { assets: st.assets, correlation: st.correlation, ...raw }, optimal: r!.optimal, maxSharpe: r!.maxSharpe, minVariance: r!.minVariance, frontier: r!.frontier.map((p) => ({ ret: p.ret, vol: p.vol, w: p.w })), qubo: q } }),
            }}
          />
        }
      />

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Panel
            title="Universe & constraints"
            code="IN"
            actions={
              <>
                <Provenance kind="illustrative" />
                <button type="button" className="btn btn-ghost btn-sm" onClick={addAsset} disabled={n >= 10}>
                  + Asset
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={removeAsset} disabled={n <= 2}>
                  − Asset
                </button>
              </>
            }
          >
            <AssetTable
              assets={st.assets}
              onChange={(rows) => setSt((s) => ({ ...s, assets: rows.map((x, i) => ({ ...s.assets[i], ...x })) }))}
              extra={{
                header: ["Min %", "Max %"],
                cells: (i) => [
                  <input key="lo" aria-label={`${st.assets[i].name} minimum weight`} type="number" className="field h-7 text-right" value={st.assets[i].lo} onChange={(e) => setSt((s) => ({ ...s, assets: s.assets.map((a, j) => (j === i ? { ...a, lo: e.target.value } : a)) }))} />,
                  <input key="hi" aria-label={`${st.assets[i].name} maximum weight`} type="number" className="field h-7 text-right" value={st.assets[i].hi} onChange={(e) => setSt((s) => ({ ...s, assets: s.assets.map((a, j) => (j === i ? { ...a, hi: e.target.value } : a)) }))} />,
                ],
              }}
            />
            <div className={`num mt-2 text-right text-[11px] ${Math.abs(curSum - 1) < 1e-6 ? "text-muted" : "text-warn"}`}>Current weights Σ = {fmt.pct(curSum, 2)}</div>
          </Panel>
          <Panel title="Objective function" code="OB">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="col-span-2">
                <SelectField label="Objective" value={st.objective} onChange={(v) => setSt((s) => ({ ...s, objective: v }))} options={OBJECTIVES} />
              </div>
              <NumberField label="Risk-free" unit="%" value={st.riskFree} onChange={(v) => setSt((s) => ({ ...s, riskFree: v }))} />
              {st.objective === "targetReturn" && <NumberField label="Target return" unit="%" value={st.targetReturn} onChange={(v) => setSt((s) => ({ ...s, targetReturn: v }))} />}
              {st.objective === "utility" && <NumberField label="Risk aversion λ" value={st.riskAversion} onChange={(v) => setSt((s) => ({ ...s, riskAversion: v }))} />}
            </div>
          </Panel>
          <Panel title="Correlation matrix" code="CR">
            <CorrelationEditor names={st.assets.map((a) => a.name)} corr={st.correlation} onChange={(correlation) => setSt((s) => ({ ...s, correlation }))} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <ErrorBanner messages={errors} />
          {opt.error && <ErrorBanner title="Optimisation infeasible" messages={[opt.error]} />}
          {!r ? (
            live ? <Loading label="Solving" /> : <Empty title="No solution">Fix the inputs to run the optimiser.</Empty>
          ) : (
            <div className={`space-y-5 ${live && !opt.error ? "" : "opacity-40"}`}>
              <MetricGrid cols={3}>
                <Metric label="Current · return / σ" value={current ? `${fmt.pct(current.ret, 1)} / ${fmt.pct(current.vol, 1)}` : "—"} sub={current ? `Sharpe ${fmt.num(sharpe(current.ret, current.vol), 2)}` : undefined} />
                <Metric label="Optimised · return / σ" value={`${fmt.pct(r.optimal.ret, 1)} / ${fmt.pct(r.optimal.vol, 1)}`} sub={`Sharpe ${fmt.num(r.optimal.sharpe, 2)}`} tone="accent" />
                <Metric label="Max feasible return" value={fmt.pct(r.maxFeasibleReturn, d)} sub="under bounds" />
              </MetricGrid>
              {r.note && <p className="border border-warn/40 px-3 py-2 text-[12.5px] text-warn">{r.note}</p>}
              {opt.loading && <Loading label="Re-solving" />}

              <Panel title="Efficient frontier" code="F1">
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 300 }}>
                    <ComposedChart margin={{ top: 8, right: 16, bottom: 18, left: 4 }}>
                      <CartesianGrid stroke={chartTheme.grid} />
                      <XAxis dataKey="vol" type="number" domain={[0, "auto"]} tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} label={{ value: "volatility σ", position: "insideBottom", offset: -10, fill: chartTheme.muted, fontSize: 10 }} />
                      <YAxis type="number" domain={["auto", "auto"]} tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                      <Tooltip {...tooltipStyle} formatter={(v) => fmt.pct(Number(v), 2)} labelFormatter={(v) => `σ ${fmt.pct(Number(v), 2)}`} />
                      <Line data={frontierData} dataKey="frontier" name="frontier" stroke={chartTheme.accent} dot={false} strokeWidth={1.5} isAnimationActive={false} />
                      <Scatter data={assetPts.map((p) => ({ vol: p.vol, assets: p.ret }))} dataKey="assets" name="assets" fill={chartTheme.muted} shape="square" isAnimationActive={false} />
                      {current && <Scatter data={[{ vol: current.vol, current: current.ret }]} dataKey="current" name="current" fill={chartTheme.warn} isAnimationActive={false} />}
                      <Scatter data={[{ vol: r.maxSharpe.vol, "max Sharpe": r.maxSharpe.ret }]} dataKey="max Sharpe" name="max Sharpe" fill={chartTheme.fg} shape="diamond" isAnimationActive={false} />
                      <Scatter data={[{ vol: r.optimal.vol, optimised: r.optimal.ret }]} dataKey="optimised" name="optimised" fill={chartTheme.accent} shape="star" isAnimationActive={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10.5px] text-muted">
                  <li><span className="text-accent">━</span> efficient frontier</li>
                  <li><span className="text-accent">★</span> optimised</li>
                  <li><span className="text-fg">◆</span> max Sharpe</li>
                  <li><span className="text-warn">●</span> current</li>
                  <li><span className="text-muted">■</span> individual assets</li>
                </ul>
              </Panel>

              <Panel title="Current vs optimised allocation" code="F2">
                <div className="h-[230px]">
                  <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 230 }}>
                    <BarChart data={allocData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                      <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                      <XAxis dataKey="name" tick={chartTheme.tick} stroke={chartTheme.axis} />
                      <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                      <Tooltip {...tooltipStyle} labelFormatter={(_, p) => (p?.[0]?.payload as { full?: string })?.full ?? ""} formatter={(v, nme) => [fmt.pct(Number(v), 2), String(nme)]} />
                      <Legend wrapperStyle={{ fontSize: 10, fontFamily: "IBM Plex Mono" }} />
                      <Bar dataKey="current" fill={chartTheme.muted} fillOpacity={0.55} isAnimationActive={false} />
                      <Bar dataKey="optimised" fill={chartTheme.accent} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <table className="mt-3 w-full text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line">
                      {["Asset", "Bounds", "Current", "Optimised", "Δ"].map((h) => (
                        <th key={h} className={`label px-2 py-1.5 font-normal ${h === "Asset" ? "" : "text-right"}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {st.assets.map((a, i) => (
                      <tr key={i} className="border-b border-line-2 last:border-0">
                        <td className="px-2 py-1.5">
                          <span className="num mr-2 text-[10px] text-muted">{String.fromCharCode(65 + i)}</span>
                          {a.name}
                        </td>
                        <td className="num px-2 py-1.5 text-right text-muted">
                          {a.lo}–{a.hi}%
                        </td>
                        <td className="num px-2 py-1.5 text-right">{fmt.pct(wCur[i], 1)}</td>
                        <td className="num px-2 py-1.5 text-right text-accent">{fmt.pct(r.optimal.w[i], 1)}</td>
                        <td className={`num px-2 py-1.5 text-right ${r.optimal.w[i] - wCur[i] >= 0 ? "text-fg" : "text-danger"}`}>{fmt.signedPct(r.optimal.w[i] - wCur[i], 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>
            </div>
          )}
        </div>
      </div>

      <Panel title="QUBO · cardinality-constrained selection" code="Q1" actions={<span className="tag">Classical annealing · CPU</span>}>
        <div className="grid gap-6 xl:grid-cols-[260px_1fr_1fr]">
          <div className="space-y-3">
            <NumberField label="Select k assets" value={st.quboK} step={1} min={1} onChange={(v) => setSt((s) => ({ ...s, quboK: v }))} />
            <NumberField label="Risk weight λ" value={st.quboLambda} onChange={(v) => setSt((s) => ({ ...s, quboLambda: v }))} />
            <NumberField label="Seed" value={st.seed} step={1} onChange={(v) => setSt((s) => ({ ...s, seed: v }))} />
            <div className="pt-1 text-[12px] leading-relaxed text-muted">
              <Tex>{"E(x)=\\tfrac{\\lambda}{k^2}x^\\top\\Sigma x-\\tfrac1k\\mu^\\top x+P(\\textstyle\\sum x_i-k)^2"}</Tex>
            </div>
          </div>
          <div>
            {qubo.error && <ErrorBanner title="QUBO error" messages={[qubo.error]} />}
            {!q ? (
              live ? <Loading label="Annealing" /> : <Empty title="No QUBO">Fix the inputs.</Empty>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-px border border-line bg-line">
                  <Metric label="Annealing energy" value={q.anneal.energy.toFixed(6)} tone="accent" />
                  <Metric
                    label={q.exact ? `Exhaustive optimum (${q.exact.evaluated} states)` : "Exhaustive search"}
                    value={q.exact ? q.exact.energy.toFixed(6) : "n > 16 · skipped"}
                    sub={q.exact ? (Math.abs(q.exact.energy - q.anneal.energy) < 1e-9 ? "gap 0 · optimal" : `gap ${(q.anneal.energy - q.exact.energy).toExponential(2)}`) : undefined}
                  />
                </div>
                <div>
                  <div className="label mb-2">Selected assets (annealing)</div>
                  <ul className="flex flex-wrap gap-2">
                    {st.assets.map((a, i) => (
                      <li key={i} className={`tag ${q.anneal.x[i] ? "tag-live" : ""}`}>
                        {String.fromCharCode(65 + i)} · {a.name.split("·")[1]?.trim() || a.name}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11.5px] text-muted">Equal weight 1/k on the selected assets. Penalty P = {q.penalty.toFixed(3)} keeps Σx = k binding.</p>
                </div>
                <div className="h-[120px]">
                  <div className="label mb-1">Energy trace · first restart</div>
                  <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 110 }}>
                    <LineChart data={q.anneal.trace.map((e, i) => ({ i, e }))} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                      <XAxis dataKey="i" hide />
                      <YAxis hide domain={["auto", "auto"]} />
                      <Tooltip {...tooltipStyle} formatter={(v) => [Number(v).toFixed(5), "energy"]} labelFormatter={(v) => `sweep ${v}`} />
                      <Line dataKey="e" stroke={chartTheme.accent} dot={false} strokeWidth={1} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
          <div>
            <div className="label mb-2">Q matrix (n × n)</div>
            {q && <QHeat Q={q.Q} />}
          </div>
        </div>
      </Panel>

      <Assumptions
        items={[
          <span key="1">
            Continuous problem <Tex>{"\\min \\tfrac12 w^\\top\\Sigma w-\\gamma\\mu^\\top w"}</Tex> s.t. <Tex>{"\\sum w_i=1,\\ \\ell_i\\le w_i\\le u_i"}</Tex>; long-only.
          </span>,
          "Solved with FISTA (accelerated projected gradient) and exact capped-simplex projection; the frontier sweeps γ, the tangency point is refined by golden-section search.",
          "Expected returns are inputs, not estimates. Optimal weights are very sensitive to them.",
          "QUBO selection is solved by a classical annealing heuristic on a CPU and verified by exhaustive search for n ≤ 16. No quantum hardware is involved.",
        ]}
      />
    </div>
  );
}

function QHeat({ Q }: { Q: number[][] }) {
  const max = Math.max(...Q.flat().map(Math.abs)) || 1;
  return (
    <div className="inline-grid gap-px border border-line bg-line" style={{ gridTemplateColumns: `repeat(${Q.length}, minmax(0, 2.25rem))` }} role="img" aria-label="Heatmap of the QUBO matrix">
      {Q.flatMap((row, i) =>
        row.map((v, j) => (
          <div key={`${i}-${j}`} className="num flex aspect-square items-center justify-center text-[9px] text-fg/70" style={{ background: divergingColor(v / max) }} title={`Q[${i},${j}] = ${v.toFixed(4)}`}>
            {i === j ? "d" : ""}
          </div>
        )),
      )}
    </div>
  );
}
