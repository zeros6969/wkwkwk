"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tex } from "@/components/Tex";
import type { PortfolioResultSerializable } from "@/lib/engines/dispatch";
import { ILLUSTRATIVE_PORTFOLIO, validateCorrelation } from "@/lib/engines/portfolio";
import { fmt } from "@/lib/format";
import { allErrors, portfolioSchema } from "@/lib/schemas";
import { useCompute } from "@/lib/useCompute";
import { useSettings } from "@/lib/useSettings";
import { AssetTable, CorrelationEditor, resizeCorrelation, type AssetRow } from "./AssetEditor";
import { chartTheme, tooltipStyle } from "./charts";
import { Assumptions, Empty, ErrorBanner, Loading, Metric, MetricGrid, NumberField, Panel, Provenance, WorkspaceHeader, WorkspaceToolbar } from "./ui";

export interface PortfolioState {
  assets: AssetRow[];
  correlation: number[][];
  confidence: string;
  horizonDays: string;
  mcPaths: string;
  seed: string;
  riskFree: string;
}

export const PORTFOLIO_DEFAULT: PortfolioState = {
  assets: ILLUSTRATIVE_PORTFOLIO.assets.map((a) => ({ name: a.name, weight: String(+(a.weight * 100).toFixed(6)), mu: String(+(a.mu * 100).toFixed(6)), sigma: String(+(a.sigma * 100).toFixed(6)) })),
  correlation: ILLUSTRATIVE_PORTFOLIO.correlation,
  confidence: "95",
  horizonDays: "1",
  mcPaths: "50000",
  seed: "20260101",
  riskFree: "4",
};

export default function PortfolioWorkspace() {
  const { decimals: d } = useSettings();
  const [st, setSt] = useState<PortfolioState>(PORTFOLIO_DEFAULT);
  const { run, result, loading, error } = useCompute("portfolio");

  const candidate = {
    assets: st.assets.map((a) => ({ name: a.name, weight: Number(a.weight) / 100, mu: Number(a.mu) / 100, sigma: Number(a.sigma) / 100 })),
    correlation: st.correlation,
    confidence: Number(st.confidence) / 100,
    horizonDays: Number(st.horizonDays),
    mcPaths: Number(st.mcPaths),
    seed: Number(st.seed),
  };
  const key = JSON.stringify(candidate);
  const parsed = useMemo(() => portfolioSchema.safeParse(JSON.parse(key)), [key]);
  const corrError = useMemo(() => (parsed.success ? validateCorrelation(parsed.data.correlation) : null), [parsed]);
  const errors = [...(parsed.success ? [] : allErrors(parsed.error)), ...(corrError ? [corrError] : [])];

  useEffect(() => {
    if (!parsed.success || corrError) return;
    const p = parsed.data;
    const t = setTimeout(() => run({ assets: p.assets, correlation: p.correlation, confidence: p.confidence, horizon: p.horizonDays / 365, mcPaths: p.mcPaths, seed: p.seed }), 250);
    return () => clearTimeout(t);
  }, [parsed, corrError, run]);

  const r = result as PortfolioResultSerializable | null;
  const valid = errors.length === 0;
  const rf = Number(st.riskFree) / 100;
  const wsum = candidate.assets.reduce((s, a) => s + (Number.isFinite(a.weight) ? a.weight : 0), 0);

  const addAsset = () =>
    setSt((s) =>
      s.assets.length >= 10 ? s : { ...s, assets: [...s.assets, { name: `Asset ${String.fromCharCode(65 + s.assets.length)}`, weight: "0", mu: "8", sigma: "50" }], correlation: resizeCorrelation(s.correlation, s.assets.length + 1) },
    );
  const removeAsset = () => setSt((s) => (s.assets.length <= 1 ? s : { ...s, assets: s.assets.slice(0, -1), correlation: resizeCorrelation(s.correlation, s.assets.length - 1) }));
  const normalize = () =>
    setSt((s) => {
      const w = s.assets.map((a) => Math.max(0, Number(a.weight) || 0));
      const tot = w.reduce((a, b) => a + b, 0);
      if (tot <= 0) return { ...s, assets: s.assets.map((a) => ({ ...a, weight: String(+(100 / s.assets.length).toFixed(4)) })) };
      return { ...s, assets: s.assets.map((a, i) => ({ ...a, weight: String(+((w[i] / tot) * 100).toFixed(4)) })) };
    });

  const chartData = r
    ? r.riskContribution.map((c, i) => ({ name: String.fromCharCode(65 + i), full: c.name, weight: candidate.assets[i]?.weight ?? 0, risk: c.percent }))
    : [];

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="PRT · Portfolio analytics"
        title="Portfolio workspace"
        description="Expected return, volatility, Value at Risk, Expected Shortfall, diversification and Euler risk contributions under a multivariate normal model, with a seeded Monte Carlo cross-check."
        right={
          <WorkspaceToolbar
            workspace="portfolio"
            params={st}
            onLoad={(p) => setSt({ ...PORTFOLIO_DEFAULT, ...p })}
            onReset={() => setSt(PORTFOLIO_DEFAULT)}
            canExport={!!r && valid}
            exports={{
              csv: () => ({
                name: "portfolio-risk",
                rows: r!.riskContribution.map((c, i) => ({ asset: c.name, weight: candidate.assets[i].weight, mu: candidate.assets[i].mu, sigma: candidate.assets[i].sigma, marginal_risk: c.marginal, risk_contribution: c.absolute, risk_contribution_pct: c.percent })),
              }),
              json: () => ({ name: "portfolio", data: { model: "multivariate normal", inputs: parsed.success ? parsed.data : candidate, result: r } }),
            }}
          />
        }
      />

      <div className="grid gap-5 2xl:grid-cols-[1fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Panel
            title="Assets"
            code="IN"
            actions={
              <>
                <Provenance kind="illustrative" detail="Default μ, σ and ρ are illustrative assumptions, not estimates." />
                <button type="button" className="btn btn-ghost btn-sm" onClick={addAsset} disabled={st.assets.length >= 10}>
                  + Asset
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={removeAsset} disabled={st.assets.length <= 1}>
                  − Asset
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={normalize}>
                  Normalise weights
                </button>
              </>
            }
          >
            <AssetTable assets={st.assets} onChange={(assets) => setSt((s) => ({ ...s, assets }))} />
            <div className={`num mt-2 text-right text-[11px] ${Math.abs(wsum - 1) < 1e-6 ? "text-muted" : "text-danger"}`}>Σ weights = {fmt.pct(wsum, 2)}</div>
          </Panel>
          <Panel title="Correlation matrix" code="CR">
            <CorrelationEditor names={st.assets.map((a) => a.name)} corr={st.correlation} onChange={(correlation) => setSt((s) => ({ ...s, correlation }))} />
          </Panel>
          <Panel title="Risk settings" code="RS">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <NumberField label="Confidence" unit="%" value={st.confidence} onChange={(v) => setSt((s) => ({ ...s, confidence: v }))} />
              <NumberField label="Horizon" unit="days" value={st.horizonDays} step={1} onChange={(v) => setSt((s) => ({ ...s, horizonDays: v }))} />
              <NumberField label="Risk-free" unit="% / yr" value={st.riskFree} onChange={(v) => setSt((s) => ({ ...s, riskFree: v }))} />
              <NumberField label="MC paths" value={st.mcPaths} step={10000} onChange={(v) => setSt((s) => ({ ...s, mcPaths: v }))} />
              <NumberField label="Seed" value={st.seed} step={1} onChange={(v) => setSt((s) => ({ ...s, seed: v }))} />
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <ErrorBanner messages={errors} />
          {error && <ErrorBanner title="Computation error" messages={[error]} />}
          {!r ? (
            valid ? <Loading /> : <Empty title="No result">Fix the inputs above to compute portfolio risk.</Empty>
          ) : (
            <div className={valid ? "" : "opacity-40"} aria-hidden={!valid}>
              <MetricGrid cols={4}>
                <Metric label="Expected return" value={fmt.pct(r.expectedReturn, d)} sub="annual" tone="accent" large />
                <Metric label="Volatility" value={fmt.pct(r.volatility, d)} sub="annual" large />
                <Metric label="Sharpe ratio" value={fmt.num(r.volatility > 0 ? (r.expectedReturn - rf) / r.volatility : NaN, 2)} sub={`rf ${fmt.pct(rf, 1)}`} large />
                <Metric label="Diversification ratio" value={fmt.num(r.diversificationRatio, 2)} sub={`eff. holdings ${fmt.num(r.effectiveHoldings, 2)}`} large />
                <Metric label={`VaR ${st.confidence}% · ${st.horizonDays}d`} value={fmt.pct(r.varParametric, d)} sub={`Monte Carlo ${fmt.pct(r.varMonteCarlo, d)}`} tone="danger" />
                <Metric label={`ES ${st.confidence}% · ${st.horizonDays}d`} value={fmt.pct(r.esParametric, d)} sub={`Monte Carlo ${fmt.pct(r.esMonteCarlo, d)}`} tone="danger" />
                <Metric label="Weighted avg. σ" value={fmt.pct(r.weightedAvgVol, d)} sub="no diversification" />
                <Metric label="Diversification benefit" value={fmt.pct(1 - r.volatility / r.weightedAvgVol, d)} sub="σ reduction" tone="accent" />
              </MetricGrid>
              {loading && <Loading label="Updating" />}

              <Panel title="Risk contribution vs capital weight" code="F1" className="mt-5">
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 260 }}>
                    <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }} barGap={2}>
                      <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                      <XAxis dataKey="name" tick={chartTheme.tick} stroke={chartTheme.axis} />
                      <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={44} />
                      <Tooltip {...tooltipStyle} labelFormatter={(_, p) => (p?.[0]?.payload as { full?: string })?.full ?? ""} formatter={(v, n) => [fmt.pct(Number(v), 2), n === "weight" ? "capital weight" : "risk contribution"]} />
                      <Legend wrapperStyle={{ fontSize: 10, fontFamily: "IBM Plex Mono", color: chartTheme.muted }} formatter={(v) => (v === "weight" ? "capital weight" : "share of portfolio σ")} />
                      <Bar dataKey="weight" fill={chartTheme.muted} fillOpacity={0.55} isAnimationActive={false} />
                      <Bar dataKey="risk" fill={chartTheme.accent} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel title="Risk decomposition" code="T1" bodyClass="p-0" className="mt-5">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-line">
                        {["Asset", "Weight", "Marginal σ", "Contribution", "Share"].map((h) => (
                          <th key={h} className={`label px-3 py-2 font-normal normal-case ${h === "Asset" ? "" : "text-right"}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {r.riskContribution.map((c, i) => (
                        <tr key={i} className="border-b border-line-2 last:border-0">
                          <td className="px-3 py-2">
                            <span className="num mr-2 text-[10px] text-muted">{String.fromCharCode(65 + i)}</span>
                            {c.name}
                          </td>
                          <td className="num px-3 py-2 text-right">{fmt.pct(candidate.assets[i]?.weight ?? NaN, 2)}</td>
                          <td className="num px-3 py-2 text-right">{fmt.pct(c.marginal, 2)}</td>
                          <td className="num px-3 py-2 text-right">{fmt.pct(c.absolute, 2)}</td>
                          <td className="num px-3 py-2 text-right text-accent">{fmt.pct(c.percent, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}
          <Assumptions
            items={[
              <span key="1">
                Returns are jointly normal with <Tex>{"\\Sigma = DRD"}</Tex>; parameters are constant over the horizon.
              </span>,
              <span key="2">
                <Tex>{"\\mathrm{VaR}_\\alpha = -(\\mu_p h - z_\\alpha\\sigma_p\\sqrt h)"}</Tex>, <Tex>{"\\mathrm{ES}_\\alpha = -(\\mu_p h - \\sigma_p\\sqrt h\\,\\varphi(z_\\alpha)/(1-\\alpha))"}</Tex>; h in years (days / 365).
              </span>,
              <span key="3">
                Euler contributions <Tex>{"RC_i = w_i(\\Sigma w)_i/\\sigma_p"}</Tex> sum exactly to <Tex>{"\\sigma_p"}</Tex>.
              </span>,
              "Monte Carlo VaR / ES use Cholesky-correlated normal draws with the given seed; agreement with the parametric values is a consistency check, not independent evidence.",
              "Normal tails understate joint crashes in digital assets.",
            ]}
          />
        </div>
      </div>
    </div>
  );
}
