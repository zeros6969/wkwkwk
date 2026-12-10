export function pct(v: number, d = 2): string {
  if (!Number.isFinite(v)) return "—";
  return `${v >= 0 ? "+" : ""}${(v * 100).toFixed(d)}%`;
}

export function pctAbs(v: number, d = 1): string {
  if (!Number.isFinite(v)) return "—";
  return `${(v * 100).toFixed(d)}%`;
}

export function compact(v: number, d = 2): string {
  if (!Number.isFinite(v)) return v === Infinity ? "∞" : "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  const units: [number, string][] = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [n, u] of units) if (a >= n) return `${(v / n).toFixed(d)}${u}`;
  return v.toFixed(a < 1 ? 4 : d);
}

export function usd(v: number, d = 2): string {
  return `$${compact(v, d)}`;
}

/** Significant-figure formatting for tiny prices. */
export function sig(v: number, s = 4): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e6) return Number(v.toPrecision(s)).toString();
  return v.toExponential(s - 1);
}
