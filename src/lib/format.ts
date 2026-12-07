export const fmt = {
  num(v: number, d = 2): string {
    if (!Number.isFinite(v)) return "—";
    return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  },
  pct(v: number, d = 2): string {
    if (!Number.isFinite(v)) return "—";
    return `${(v * 100).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}%`;
  },
  compact(v: number, d = 2): string {
    if (!Number.isFinite(v)) return "—";
    return v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: d });
  },
  signedPct(v: number, d = 2): string {
    if (!Number.isFinite(v)) return "—";
    return `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(d)}%`;
  },
};
