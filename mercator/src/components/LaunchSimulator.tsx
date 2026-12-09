"use client";

import { useMemo, useState } from "react";
import { buy, circulating, createPool, curve, fdv, price, quoteToReachFdv, runTape, validateParams, type LaunchParams, type Trade } from "@/lib/engines/launch";
import { compact, pct, pctAbs, sig } from "@/lib/format";

const DEFAULTS: LaunchParams = { supply: 1_000_000_000, startFdv: 5_000, maxFdv: 1e12, feeBps: 100 };
const DEFAULT_TAPE: Trade[] = [
  { side: "buy", amount: 200, label: "First buyer" },
  { side: "buy", amount: 1_000 },
  { side: "buy", amount: 2_500 },
  { side: "sell", amount: 20_000_000, label: "Early seller" },
  { side: "buy", amount: 5_000 },
];

function NumField({ label, value, onChange, step, hint, invalid }: { label: string; value: number; onChange: (v: number) => void; step?: number; hint?: string; invalid?: boolean }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        className="field mt-1.5"
        type="number"
        inputMode="decimal"
        value={Number.isFinite(value) ? value : ""}
        step={step}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      />
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

function Chart({ params, quote }: { params: LaunchParams; quote: string }) {
  const W = 720,
    H = 300,
    pl = 64,
    pr = 56,
    pt = 16,
    pb = 36;
  const pool = createPool(params);
  const target = Math.min(params.maxFdv, params.startFdv * 2000);
  const maxQ = Math.max(1, quoteToReachFdv(pool, target));
  const pts = curve(pool, maxQ, 160);
  const lo = Math.log10(params.startFdv),
    hi = Math.log10(target);
  const x = (q: number) => pl + (q / maxQ) * (W - pl - pr);
  const y = (f: number) => pt + (1 - (Math.log10(f) - lo) / (hi - lo)) * (H - pt - pb);
  const ys = (s: number) => pt + (1 - s) * (H - pt - pb);
  const fdvPath = pts.map((p, i) => `${i ? "L" : "M"}${x(p.quoteIn).toFixed(1)},${y(p.fdv).toFixed(1)}`).join("");
  const soldPath = pts.map((p, i) => `${i ? "L" : "M"}${x(p.quoteIn).toFixed(1)},${ys(p.sold).toFixed(1)}`).join("");
  const decades: number[] = [];
  for (let d = Math.ceil(lo); d <= Math.floor(hi); d++) decades.push(10 ** d);
  const xt = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxQ);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="FDV and share of supply sold against cumulative buy volume">
        {decades.map((d) => (
          <g key={d}>
            <line x1={pl} x2={W - pr} y1={y(d)} y2={y(d)} stroke="var(--color-line-2)" />
            <text x={pl - 8} y={y(d) + 4} textAnchor="end" className="num" fontSize="10" fill="var(--color-muted)">
              {compact(d, 0)}
            </text>
          </g>
        ))}
        {[0, 0.5, 1].map((s) => (
          <text key={s} x={W - pr + 8} y={ys(s) + 4} className="num" fontSize="10" fill="var(--color-teal)">
            {pctAbs(s, 0)}
          </text>
        ))}
        {xt.map((q) => (
          <text key={q} x={x(q)} y={H - 14} textAnchor="middle" className="num" fontSize="10" fill="var(--color-muted)">
            {compact(q, 1)}
          </text>
        ))}
        <line x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} stroke="var(--color-line)" />
        <path d={soldPath} fill="none" stroke="var(--color-teal)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={fdvPath} fill="none" stroke="var(--color-brass)" strokeWidth="2" />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
        <span>
          <span className="mr-2 inline-block h-0.5 w-4 bg-brass align-middle" />
          FDV in {quote} (log scale, left)
        </span>
        <span>
          <span className="mr-2 inline-block h-0.5 w-4 border-t border-dashed border-teal align-middle" />
          Share of supply sold (right)
        </span>
        <span>x-axis: cumulative buys in {quote}, fees included</span>
      </figcaption>
    </figure>
  );
}

export function LaunchSimulator() {
  const [p, setP] = useState<LaunchParams>(DEFAULTS);
  const [quote, setQuote] = useState("USD");
  const [tape, setTape] = useState<Trade[]>(DEFAULT_TAPE);
  const [probe, setProbe] = useState(1_000);
  const err = validateParams(p);

  const model = useMemo(() => {
    if (err) return null;
    const pool = createPool(p);
    const milestones = [10, 100, 1_000]
      .map((m) => p.startFdv * m)
      .filter((f) => f <= p.maxFdv)
      .map((f) => {
        const q = quoteToReachFdv(pool, f);
        const r = buy(pool, q);
        return { fdv: f, quote: q, sold: circulating(r.state) / p.supply, fees: r.feePaid };
      });
    const validTape = tape.filter((t) => t.amount >= 0 && Number.isFinite(t.amount));
    const { rows, final } = runTape(p, validTape);
    const probeResult = Number.isFinite(probe) && probe >= 0 ? buy(final, probe) : null;
    return { pool, milestones, rows, final, probeResult };
  }, [p, tape, probe, err]);

  const set = (k: keyof LaunchParams) => (v: number) => setP((s) => ({ ...s, [k]: v }));
  const setTrade = (i: number, patch: Partial<Trade>) => setTape((t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
      <aside className="panel h-fit space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="label text-fg">Launch parameters</h2>
          <span className="tag tag-warn">Illustrative</span>
        </div>
        <NumField label="Supply in pool" value={p.supply} onChange={set("supply")} step={1_000_000} invalid={!(p.supply > 0)} />
        <label className="block">
          <span className="label">Quote asset label</span>
          <input className="field mt-1.5" value={quote} maxLength={10} onChange={(e) => setQuote(e.target.value || "quote")} />
          <span className="mt-1 block text-[11px] text-muted">All amounts below are in this unit.</span>
        </label>
        <NumField label={`Starting FDV (${quote})`} value={p.startFdv} onChange={set("startFdv")} invalid={!(p.startFdv > 0)} hint="Valuation at the bottom of the range." />
        <NumField label={`Range-end FDV (${quote})`} value={p.maxFdv} onChange={set("maxFdv")} invalid={!(p.maxFdv > p.startFdv)} hint="Top of the position. Very large ≈ open-ended." />
        <NumField label="Swap fee (bps)" value={p.feeBps} onChange={set("feeBps")} invalid={!(p.feeBps >= 0 && p.feeBps < 10_000)} hint="100 bps = 1%. Charged on input." />
        <button type="button" className="btn btn-ghost btn-sm w-full justify-center" onClick={() => (setP(DEFAULTS), setTape(DEFAULT_TAPE))}>
          Reset
        </button>
        <p className="text-[11px] leading-relaxed text-muted">
          Defaults are examples, not Montra&apos;s parameters. Enter the values Montra shows for a launch to model it.
        </p>
      </aside>

      <div className="min-w-0 space-y-8">
        {err || !model ? (
          <p role="alert" className="panel border-rhumb p-4 text-sm text-rhumb">
            {err}
          </p>
        ) : (
          <>
            <div className="grid gap-px border border-line bg-line sm:grid-cols-3">
              {[
                ["Start price", `${sig(price(model.pool))} ${quote}`],
                ["Liquidity (L)", compact(model.pool.L, 3)],
                [`Tokens per 1 ${quote} at start`, compact(1 / price(model.pool), 2)],
              ].map(([k, v]) => (
                <div key={k} className="bg-sea p-4">
                  <p className="label">{k}</p>
                  <p className="num mt-2 text-lg">{v}</p>
                </div>
              ))}
            </div>

            <section className="panel p-5">
              <h2 className="display text-2xl">The curve</h2>
              <p className="mt-1 text-sm text-muted">How far the valuation travels as buy volume flows in, and how much of the supply leaves the pool on the way.</p>
              <div className="mt-5">
                <Chart params={p} quote={quote} />
              </div>
            </section>

            <section>
              <h2 className="display text-2xl">Milestones</h2>
              <p className="mt-1 text-sm text-muted">Net buy volume needed, from launch, to reach each valuation. Sells along the way would raise these numbers.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="label border-b border-line text-left">
                      <th className="py-2 pr-4 font-normal">FDV</th>
                      <th className="py-2 pr-4 font-normal">Multiple</th>
                      <th className="py-2 pr-4 font-normal">Buys needed ({quote})</th>
                      <th className="py-2 pr-4 font-normal">of which fees</th>
                      <th className="py-2 font-normal">Supply sold</th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {model.milestones.map((m) => (
                      <tr key={m.fdv} className="border-b border-line-2">
                        <td className="py-2 pr-4">{compact(m.fdv)}</td>
                        <td className="py-2 pr-4 text-brass">{compact(m.fdv / p.startFdv, 0)}×</td>
                        <td className="py-2 pr-4">{compact(m.quote)}</td>
                        <td className="py-2 pr-4 text-muted">{compact(m.fees)}</td>
                        <td className="py-2">{pctAbs(m.sold, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="display text-2xl">Trade tape</h2>
                  <p className="mt-1 text-sm text-muted">Trades run in order against the pool. Buys are in {quote}; sells are in tokens.</p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTape((t) => [...t, { side: "buy", amount: 500 }])}>
                  + Add trade
                </button>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[820px] text-sm">
                  <thead>
                    <tr className="label border-b border-line text-left">
                      <th className="py-2 pr-3 font-normal">#</th>
                      <th className="py-2 pr-3 font-normal">Side</th>
                      <th className="py-2 pr-3 font-normal">Amount in</th>
                      <th className="py-2 pr-3 font-normal">Out</th>
                      <th className="py-2 pr-3 font-normal">Avg price</th>
                      <th className="py-2 pr-3 font-normal">Price impact</th>
                      <th className="py-2 pr-3 font-normal">FDV after</th>
                      <th className="py-2 pr-3 font-normal">Sold</th>
                      <th className="py-2 font-normal">
                        <span className="sr-only">Remove</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {tape.map((t, i) => {
                      const r = model.rows[i];
                      return (
                        <tr key={i} className="border-b border-line-2 align-middle">
                          <td className="py-1.5 pr-3 text-muted">{i + 1}</td>
                          <td className="py-1.5 pr-3">
                            <select
                              className="field h-8 w-20"
                              value={t.side}
                              aria-label={`Trade ${i + 1} side`}
                              onChange={(e) => setTrade(i, { side: e.target.value as Trade["side"] })}
                            >
                              <option value="buy">Buy</option>
                              <option value="sell">Sell</option>
                            </select>
                          </td>
                          <td className="py-1.5 pr-3">
                            <input
                              className="field h-8 w-36"
                              type="number"
                              value={Number.isFinite(t.amount) ? t.amount : ""}
                              aria-label={`Trade ${i + 1} amount`}
                              aria-invalid={!(t.amount >= 0) || undefined}
                              onChange={(e) => setTrade(i, { amount: e.target.value === "" ? NaN : Number(e.target.value) })}
                            />
                          </td>
                          {r && t.amount >= 0 ? (
                            <>
                              <td className="py-1.5 pr-3">
                                {compact(r.amountOut)} {t.side === "buy" ? "tok" : quote}
                                {r.capped && <span className="tag tag-danger ml-2">range end</span>}
                              </td>
                              <td className="py-1.5 pr-3">{sig(r.avgPrice)}</td>
                              <td className={`py-1.5 pr-3 ${r.priceImpact >= 0 ? "text-teal" : "text-rhumb"}`}>{pct(r.priceImpact)}</td>
                              <td className="py-1.5 pr-3">{compact(r.fdvAfter)}</td>
                              <td className="py-1.5 pr-3">{pctAbs(r.soldAfter, 2)}</td>
                            </>
                          ) : (
                            <td colSpan={5} className="py-1.5 pr-3 text-muted">
                              Enter a non-negative amount.
                            </td>
                          )}
                          <td className="py-1.5">
                            <button type="button" className="px-2 text-muted hover:text-rhumb" aria-label={`Remove trade ${i + 1}`} onClick={() => setTape((x) => x.filter((_, j) => j !== i))}>
                              ×
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel grid gap-6 p-5 md:grid-cols-[260px_1fr]">
              <div>
                <h2 className="display text-2xl">Next buy</h2>
                <p className="mt-1 text-sm text-muted">Quote a buy against the pool as the tape left it.</p>
                <div className="mt-4">
                  <NumField label={`Spend (${quote})`} value={probe} onChange={setProbe} invalid={!(probe >= 0)} />
                </div>
              </div>
              {model.probeResult && (
                <dl className="grid grid-cols-2 gap-px self-start border border-line bg-line sm:grid-cols-3">
                  {[
                    ["Tokens out", compact(model.probeResult.amountOut)],
                    ["Share of supply", pctAbs(model.probeResult.amountOut / p.supply, 3)],
                    ["Avg price", sig(model.probeResult.avgPrice)],
                    ["Slippage vs spot", pct(model.probeResult.slippage)],
                    ["Price impact", pct(model.probeResult.priceImpact)],
                    ["FDV after", compact(fdv(model.probeResult.state))],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-sea p-3">
                      <dt className="label">{k}</dt>
                      <dd className="num mt-1">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
