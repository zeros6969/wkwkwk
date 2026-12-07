"use client";

import { useEffect, useMemo, useState } from "react";
import { Tex } from "@/components/Tex";
import { ILLUSTRATIVE_NETWORK, propagate, systemicImportance, type ContagionEdge, type ContagionNode } from "@/lib/engines/contagion";
import { fmt } from "@/lib/format";
import { allErrors, contagionSchema } from "@/lib/schemas";
import { useSettings } from "@/lib/useSettings";
import { chartTheme, useWidth } from "./charts";
import { Assumptions, ErrorBanner, Metric, MetricGrid, Panel, Provenance, RangeField, WorkspaceHeader, WorkspaceToolbar } from "./ui";

interface State {
  nodes: ContagionNode[];
  edges: ContagionEdge[];
  shock: number; // %
  recovery: number; // %
  exposureScale: number;
}
const DEFAULT: State = { nodes: ILLUSTRATIVE_NETWORK.nodes, edges: ILLUSTRATIVE_NETWORK.edges, shock: 25, recovery: 30, exposureScale: 1 };

export default function ContagionWorkspace() {
  const { decimals: d, reduceMotion } = useSettings();
  const [st, setSt] = useState<State>(DEFAULT);
  const [selected, setSelected] = useState<string>(DEFAULT.nodes[0].id);
  const [round, setRound] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [newEdge, setNewEdge] = useState<{ to: string; exposure: string }>({ to: "", exposure: "10" });

  const input = { nodes: st.nodes, edges: st.edges, shock: st.shock / 100, recovery: st.recovery / 100, exposureScale: st.exposureScale };
  const parsed = contagionSchema.safeParse(input);
  const res = useMemo(() => (parsed.success ? propagate(parsed.data) : null), [st]);
  const importance = useMemo(
    () => (parsed.success ? systemicImportance({ nodes: st.nodes, edges: st.edges, recovery: st.recovery / 100, exposureScale: st.exposureScale }).sort((a, b) => b.lossToOthers - a.lossToOthers) : []),
    [st],
  );
  const lastRound = res ? res.rounds.length - 1 : 0;
  const shown = round === null ? lastRound : Math.min(round, lastRound);
  const h = res ? res.rounds[shown] : st.nodes.map(() => 0);

  useEffect(() => {
    if (!playing || !res) return;
    if (reduceMotion) {
      setRound(lastRound);
      setPlaying(false);
      return;
    }
    const t = setInterval(() => {
      setRound((r) => {
        const next = (r ?? -1) + 1;
        if (next >= lastRound) {
          setPlaying(false);
          return lastRound;
        }
        return next;
      });
    }, 650);
    return () => clearInterval(t);
  }, [playing, res, lastRound, reduceMotion]);

  const node = st.nodes.find((n) => n.id === selected);
  const updateNode = (id: string, patch: Partial<ContagionNode>) => setSt((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  const updateEdge = (i: number, exposure: number) => setSt((s) => ({ ...s, edges: s.edges.map((e, k) => (k === i ? { ...e, exposure } : e)) }));
  const removeEdge = (i: number) => setSt((s) => ({ ...s, edges: s.edges.filter((_, k) => k !== i) }));
  const addEdge = () => {
    const ex = Number(newEdge.exposure);
    if (!newEdge.to || !Number.isFinite(ex) || ex < 0 || !node) return;
    setSt((s) => {
      const existing = s.edges.findIndex((e) => e.from === node.id && e.to === newEdge.to);
      if (existing >= 0) return { ...s, edges: s.edges.map((e, k) => (k === existing ? { ...e, exposure: ex } : e)) };
      return { ...s, edges: [...s.edges, { from: node.id, to: newEdge.to, exposure: ex }] };
    });
    setNewEdge({ to: "", exposure: "10" });
  };

  return (
    <div className="space-y-5">
      <WorkspaceHeader
        code="CTG · Contagion Engine"
        title="Contagion workspace"
        description="A dependency graph of protocol archetypes. A collateral price shock creates initial distress, which propagates along exposures in proportion to capital buffers."
        right={
          <WorkspaceToolbar
            workspace="contagion"
            params={st}
            onLoad={(p) => {
              setSt({ ...DEFAULT, ...p });
              setRound(null);
            }}
            onReset={() => {
              setSt(DEFAULT);
              setRound(null);
              setSelected(DEFAULT.nodes[0].id);
            }}
            canExport={!!res}
            exports={{
              csv: () => ({
                name: "contagion-nodes",
                rows: st.nodes.map((n, i) => ({ id: n.id, label: n.label, capital: n.capital, collateral: n.collateral, h_initial: res!.rounds[0][i], h_final: res!.final[i], loss: res!.losses[i], impaired: res!.defaulted[i] })),
              }),
              json: () => ({ name: "contagion", data: { model: "linear propagation (DebtRank-style)", inputs: input, result: { rounds: res!.rounds, final: res!.final, totalLoss: res!.totalLoss, directLoss: res!.directLoss, contagionLoss: res!.contagionLoss, systemicImpact: res!.systemicImpact, converged: res!.converged }, systemicImportance: importance } }),
            }}
          />
        }
      />

      {!parsed.success && <ErrorBanner messages={allErrors(parsed.error)} />}

      {res && (
        <MetricGrid cols={6}>
          <Metric label="Total capital" value={fmt.num(res.totalCapital, 0)} sub="units" />
          <Metric label="Direct loss" value={fmt.num(res.directLoss, d)} sub="from collateral shock" tone="warn" />
          <Metric label="Contagion loss" value={fmt.num(res.contagionLoss, d)} sub={`${fmt.pct(res.totalLoss ? res.contagionLoss / res.totalLoss : 0, 1)} of total`} tone="danger" />
          <Metric label="Systemic impact" value={fmt.pct(res.systemicImpact, d)} sub="capital-weighted" tone="danger" large />
          <Metric label="Impaired nodes" value={`${res.defaulted.filter(Boolean).length} / ${st.nodes.length}`} sub="buffer exhausted" />
          <Metric label="Rounds" value={String(lastRound)} sub={res.converged ? "converged" : "max rounds hit"} />
        </MetricGrid>
      )}

      <div className="grid gap-5 2xl:grid-cols-[1fr_340px] xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          <Panel
            title="Dependency graph"
            code="F1"
            actions={
              <>
                <Provenance kind="illustrative" detail="Generic archetypes with illustrative balances — not real protocols." />
              </>
            }
          >
            <Graph nodes={st.nodes} edges={st.edges} h={h} selected={selected} onSelect={setSelected} defaulted={res ? h.map((v) => v >= 1 - 1e-12) : []} />
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setRound(0); setPlaying(true); }} disabled={!res}>
                ▶ Play propagation
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRound((r) => Math.max(0, (r ?? lastRound) - 1))} disabled={!res}>
                ← Round
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRound((r) => Math.min(lastRound, (r ?? lastRound) + 1))} disabled={!res}>
                Round →
              </button>
              <span className="num text-[11px] text-muted">
                round {shown} / {lastRound}
                {shown === 0 ? " · initial shock" : shown === lastRound ? " · final state" : ""}
              </span>
              <span className="ml-auto flex items-center gap-2 text-[11px] text-muted">
                <span className="inline-block h-2.5 w-8" style={{ background: "linear-gradient(90deg, #171C17, #D2F5A3 55%, #E58A76)" }} /> buffer loss 0 → 100%
              </span>
            </div>
          </Panel>

          <Panel title="Node outcomes" code="T1" bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line">
                    {["Node", "Capital C", "Collateral V", "h(0)", "h(final)", "Loss", "Status"].map((x) => (
                      <th key={x} className={`label px-3 py-2 font-normal ${x === "Node" ? "" : "text-right"}`}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {res &&
                    st.nodes.map((n, i) => (
                      <tr key={n.id} className={`cursor-pointer border-b border-line-2 last:border-0 hover:bg-ink-2 ${selected === n.id ? "bg-ink-2" : ""}`} onClick={() => setSelected(n.id)}>
                        <td className="px-3 py-2">{n.label}</td>
                        <td className="num px-3 py-2 text-right">{fmt.num(n.capital, 0)}</td>
                        <td className="num px-3 py-2 text-right">{fmt.num(n.collateral, 0)}</td>
                        <td className="num px-3 py-2 text-right">{fmt.pct(res.rounds[0][i], 1)}</td>
                        <td className="num px-3 py-2 text-right">{fmt.pct(res.final[i], 1)}</td>
                        <td className="num px-3 py-2 text-right">{fmt.num(res.losses[i], d)}</td>
                        <td className="px-3 py-2 text-right">{res.defaulted[i] ? <span className="tag tag-danger">Impaired</span> : res.final[i] > 0.5 ? <span className="tag tag-warn">Stressed</span> : <span className="tag">Solvent</span>}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Network vulnerability · loss to others if a node fails alone" code="F2">
            <ul className="space-y-2">
              {importance.map((r) => {
                const max = importance[0]?.lossToOthers || 1;
                return (
                  <li key={r.id} className="grid grid-cols-[11rem_1fr_7rem] items-center gap-3 text-[12.5px] max-sm:grid-cols-[1fr_6rem]">
                    <span className="truncate text-[#c3c7ba]">{r.label}</span>
                    <span className="relative h-3 max-sm:hidden">
                      <span className="absolute inset-y-0 left-0 bg-danger/60" style={{ width: `${(r.lossToOthers / max) * 100}%` }} />
                    </span>
                    <span className="num text-right">
                      {fmt.num(r.lossToOthers, 1)} <span className="text-muted">· {r.impaired} imp.</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Stress assumptions" code="IN">
            <div className="space-y-4">
              <RangeField label="Collateral price shock s" value={st.shock} min={0} max={100} step={1} format={(v) => `−${v}%`} onChange={(v) => { setSt((s) => ({ ...s, shock: v })); setRound(null); }} />
              <RangeField label="Recovery rate R" value={st.recovery} min={0} max={100} step={1} format={(v) => `${v}%`} onChange={(v) => { setSt((s) => ({ ...s, recovery: v })); setRound(null); }} />
              <RangeField label="Exposure multiplier κ" value={st.exposureScale} min={0} max={3} step={0.05} format={(v) => `×${v.toFixed(2)}`} onChange={(v) => { setSt((s) => ({ ...s, exposureScale: v })); setRound(null); }} />
            </div>
          </Panel>

          {node && (
            <Panel title={`Node · ${node.label}`} code="ED">
              <div className="space-y-4">
                <RangeField label="Capital buffer C" value={node.capital} min={5} max={400} step={5} format={(v) => fmt.num(v, 0)} onChange={(v) => { updateNode(node.id, { capital: v }); setRound(null); }} />
                <RangeField label="Volatile collateral V" value={node.collateral} min={0} max={800} step={5} format={(v) => fmt.num(v, 0)} onChange={(v) => { updateNode(node.id, { collateral: v }); setRound(null); }} />
                <p className="text-[11.5px] text-muted">
                  Collateral concentration V/C = <span className="num text-fg">{fmt.num(node.collateral / node.capital, 2)}×</span>
                </p>
                <div>
                  <div className="label mb-2">Exposures of this node</div>
                  {st.edges.filter((e) => e.from === node.id).length === 0 && <p className="text-[12px] text-muted">No outgoing exposures.</p>}
                  <ul className="space-y-2">
                    {st.edges.map((e, i) =>
                      e.from === node.id ? (
                        <li key={`${e.from}-${e.to}`} className="grid grid-cols-[1fr_5rem_1.5rem] items-center gap-2">
                          <span className="truncate text-[12.5px] text-[#c3c7ba]">→ {st.nodes.find((n) => n.id === e.to)?.label}</span>
                          <input
                            aria-label={`Exposure to ${e.to}`}
                            type="number"
                            min={0}
                            className="field h-7 text-right"
                            value={e.exposure}
                            onChange={(ev) => {
                              const v = Number(ev.target.value);
                              if (Number.isFinite(v) && v >= 0) updateEdge(i, v);
                              setRound(null);
                            }}
                          />
                          <button type="button" className="text-muted hover:text-danger" aria-label={`Remove exposure to ${e.to}`} onClick={() => removeEdge(i)}>
                            ×
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                  <div className="mt-3 grid grid-cols-[1fr_4.5rem_auto] gap-2">
                    <select aria-label="New exposure target" className="field h-8" value={newEdge.to} onChange={(e) => setNewEdge((x) => ({ ...x, to: e.target.value }))}>
                      <option value="">Add exposure to…</option>
                      {st.nodes
                        .filter((n) => n.id !== node.id)
                        .map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.label}
                          </option>
                        ))}
                    </select>
                    <input aria-label="New exposure amount" type="number" min={0} className="field h-8" value={newEdge.exposure} onChange={(e) => setNewEdge((x) => ({ ...x, exposure: e.target.value }))} />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={addEdge} disabled={!newEdge.to}>
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </Panel>
          )}

          <Assumptions
            items={[
              <span key="1">
                Initial distress <Tex>{"h_i(0)=\\min(1, sV_i/C_i)"}</Tex>.
              </span>,
              <span key="2">
                Impact <Tex>{"\\Lambda_{ij}=(1-R)\\kappa E_{ij}/C_i"}</Tex>; only new distress propagates each round.
              </span>,
              "Linear transmission; no fire-sale feedback, liquidation auctions or timing.",
              "Edge i → j: i holds exposure to j. Arrows in the graph show the direction stress travels (j → i).",
              "Network and balances are illustrative archetypes, not real protocols.",
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function heat(h: number): string {
  // ink → accent → danger
  const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
  const c0 = [23, 28, 23];
  const c1 = [210, 245, 163];
  const c2 = [229, 138, 118];
  const [a, b, t] = h < 0.55 ? [c0, c1, h / 0.55] : [c1, c2, (h - 0.55) / 0.45];
  return `rgb(${lerp(a[0], b[0], t)},${lerp(a[1], b[1], t)},${lerp(a[2], b[2], t)})`;
}

function Graph({ nodes, edges, h, selected, onSelect, defaulted }: { nodes: ContagionNode[]; edges: ContagionEdge[]; h: number[]; selected: string; onSelect: (id: string) => void; defaulted: boolean[] }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = Math.max(340, Math.min(520, W * 0.56));
  const pad = 56;
  const P = (n: ContagionNode) => ({ x: pad + n.x * (W - 2 * pad), y: pad * 0.6 + n.y * (H - pad * 1.5) });
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const maxEx = Math.max(1, ...edges.map((e) => e.exposure));
  const maxCap = Math.max(...nodes.map((n) => n.capital));
  const r = (n: ContagionNode) => 12 + 16 * Math.sqrt(n.capital / maxCap);

  return (
    <div ref={ref}>
      <svg width={W} height={H} role="img" aria-label="Protocol dependency graph. Node colour shows the share of capital buffer lost.">
        <defs>
          <marker id="ctg-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 L8 4 L0 8 z" fill={chartTheme.muted} />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = nodes[idx.get(e.to)!];
          const b = nodes[idx.get(e.from)!];
          if (!a || !b) return null;
          const pa = P(a);
          const pb = P(b);
          const dx = pb.x - pa.x;
          const dy = pb.y - pa.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const sx = pa.x + ux * r(a);
          const sy = pa.y + uy * r(a);
          const ex = pb.x - ux * (r(b) + 4);
          const ey = pb.y - uy * (r(b) + 4);
          const mx = (sx + ex) / 2 - uy * 18;
          const my = (sy + ey) / 2 + ux * 18;
          const active = h[idx.get(e.to)!] > 0;
          const sel = e.from === selected || e.to === selected;
          return (
            <path
              key={`${e.from}-${e.to}`}
              d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
              fill="none"
              stroke={active ? chartTheme.accent : chartTheme.muted}
              strokeOpacity={sel ? 0.9 : active ? 0.55 : 0.3}
              strokeWidth={0.75 + 3 * (e.exposure / maxEx)}
              markerEnd="url(#ctg-arrow)"
            />
          );
        })}
        {nodes.map((n, i) => {
          const p = P(n);
          const rad = r(n);
          const isSel = n.id === selected;
          return (
            <g
              key={n.id}
              role="button"
              tabIndex={0}
              aria-label={`${n.label}: ${(h[i] * 100).toFixed(1)}% buffer loss`}
              aria-pressed={isSel}
              onClick={() => onSelect(n.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(n.id))}
              className="cursor-pointer outline-none"
            >
              <circle cx={p.x} cy={p.y} r={rad} fill={heat(h[i] ?? 0)} stroke={isSel ? chartTheme.fg : chartTheme.axis} strokeWidth={isSel ? 1.5 : 1} style={{ transition: "fill 400ms" }} />
              {defaulted[i] && <path d={`M${p.x - rad * 0.5},${p.y - rad * 0.5} L${p.x + rad * 0.5},${p.y + rad * 0.5} M${p.x + rad * 0.5},${p.y - rad * 0.5} L${p.x - rad * 0.5},${p.y + rad * 0.5}`} stroke="#101310" strokeWidth={1.5} />}
              <text x={p.x} y={p.y + rad + 14} textAnchor="middle" fontSize="11" paintOrder="stroke" stroke="#101310" strokeWidth={4} strokeLinejoin="round" fill={isSel ? chartTheme.fg : "#C3C7BA"} fontFamily="IBM Plex Sans, sans-serif">
                {n.label}
              </text>
              <text x={p.x} y={p.y + rad + 27} textAnchor="middle" {...chartTheme.tick} paintOrder="stroke" stroke="#101310" strokeWidth={4} strokeLinejoin="round" fill={h[i] > 0 ? chartTheme.accent : chartTheme.muted}>
                h={(h[i] * 100).toFixed(1)}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
