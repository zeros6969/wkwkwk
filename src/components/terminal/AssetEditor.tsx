"use client";

import { divergingColor } from "./charts";

export interface AssetRow {
  name: string;
  weight: string;
  mu: string;
  sigma: string;
}

export function resizeCorrelation(corr: number[][], n: number): number[][] {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : (corr[i]?.[j] ?? 0))));
}

export function AssetTable({
  assets,
  onChange,
  showWeight = true,
  extra,
}: {
  assets: AssetRow[];
  onChange: (rows: AssetRow[]) => void;
  showWeight?: boolean;
  extra?: { header: string[]; cells: (i: number) => React.ReactNode[] };
}) {
  const set = (i: number, k: keyof AssetRow, v: string) => onChange(assets.map((a, j) => (j === i ? { ...a, [k]: v } : a)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-line">
            <th className="label px-2 py-2 font-normal">Asset</th>
            {showWeight && <th className="label px-2 py-2 text-right font-normal">Weight %</th>}
            <th className="label px-2 py-2 text-right font-normal normal-case">μ % / yr</th>
            <th className="label px-2 py-2 text-right font-normal normal-case">σ % / yr</th>
            {extra?.header.map((h) => (
              <th key={h} className="label px-2 py-2 text-right font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assets.map((a, i) => (
            <tr key={i} className="border-b border-line-2 last:border-0">
              <td className="px-2 py-1.5">
                <input aria-label={`Asset ${i + 1} name`} className="field h-7 font-sans" value={a.name} maxLength={40} onChange={(e) => set(i, "name", e.target.value)} />
              </td>
              {showWeight && (
                <td className="w-24 px-2 py-1.5">
                  <input aria-label={`${a.name} weight`} type="number" className="field h-7 text-right" value={a.weight} onChange={(e) => set(i, "weight", e.target.value)} />
                </td>
              )}
              <td className="w-24 px-2 py-1.5">
                <input aria-label={`${a.name} expected return`} type="number" className="field h-7 text-right" value={a.mu} onChange={(e) => set(i, "mu", e.target.value)} />
              </td>
              <td className="w-24 px-2 py-1.5">
                <input aria-label={`${a.name} volatility`} type="number" className="field h-7 text-right" value={a.sigma} onChange={(e) => set(i, "sigma", e.target.value)} />
              </td>
              {extra?.cells(i).map((c, k) => (
                <td key={k} className="w-24 px-2 py-1.5">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CorrelationEditor({ names, corr, onChange }: { names: string[]; corr: number[][]; onChange: (c: number[][]) => void }) {
  const set = (i: number, j: number, v: number) => {
    const next = corr.map((r) => r.slice());
    next[i][j] = v;
    next[j][i] = v;
    onChange(next);
  };
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-[12px]">
        <thead>
          <tr>
            <th />
            {names.map((n, j) => (
              <th key={j} className="label max-w-20 truncate px-1 pb-1 text-center font-normal" title={n}>
                {String.fromCharCode(65 + j)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {corr.map((row, i) => (
            <tr key={i}>
              <th className="label whitespace-nowrap pr-2 text-left font-normal" title={names[i]}>
                {String.fromCharCode(65 + i)} <span className="normal-case tracking-normal text-muted">{names[i]?.slice(0, 14)}</span>
              </th>
              {row.map((v, j) => (
                <td key={j} className="border border-line p-0" style={{ background: divergingColor(v) }}>
                  {i === j ? (
                    <div className="num flex h-8 w-16 items-center justify-center text-[11px] text-ink">1.00</div>
                  ) : j < i ? (
                    <div className="num flex h-8 w-16 items-center justify-center text-[11px] text-fg/80">{v.toFixed(2)}</div>
                  ) : (
                    <input
                      aria-label={`Correlation ${names[i]} / ${names[j]}`}
                      type="number"
                      step={0.05}
                      min={-1}
                      max={1}
                      className="num h-8 w-16 appearance-none bg-transparent text-center [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none text-[11px] text-fg focus:outline focus:outline-1 focus:outline-accent"
                      value={v}
                      onChange={(e) => {
                        const x = Number(e.target.value);
                        if (Number.isFinite(x)) set(i, j, Math.max(-1, Math.min(1, x)));
                      }}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-muted">Edit the upper triangle; the matrix is kept symmetric. Must be positive definite.</p>
    </div>
  );
}
