import { runGbm } from "@/lib/engines/gbm";
import { fmt } from "@/lib/format";

/**
 * Static figure computed at build time with the same engine the terminal uses.
 * The caption states the exact inputs so the figure can be reproduced.
 */
export function FanFigure() {
  const params = { s0: 100, mu: 0.08, sigma: 0.6, horizon: 1, paths: 4000, steps: 64, seed: 7, samplePaths: 24, confidence: 0.9 };
  const r = runGbm(params);
  const W = 640;
  const H = 300;
  const pad = { l: 40, r: 10, t: 14, b: 26 };
  const maxY = r.bands.reduce((m, b) => Math.max(m, b.p95), 0) * 1.08;
  const minY = 0;
  const X = (t: number) => pad.l + (t / params.horizon) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - (v - minY) / (maxY - minY)) * (H - pad.t - pad.b);
  const area = (lo: "p05" | "p25", hi: "p95" | "p75") =>
    `M${r.bands.map((b) => `${X(b.t).toFixed(1)},${Y(b[hi]).toFixed(1)}`).join("L")}L${[...r.bands]
      .reverse()
      .map((b) => `${X(b.t).toFixed(1)},${Y(b[lo]).toFixed(1)}`)
      .join("L")}Z`;
  const line = (k: "p50") => `M${r.bands.map((b) => `${X(b.t).toFixed(1)},${Y(b[k]).toFixed(1)}`).join("L")}`;
  const ticks = [0, 50, 100, 150, 200, 250].filter((v) => v <= maxY);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Fan chart of 4,000 geometric Brownian motion paths with 5–95 % and 25–75 % bands and the median.">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} stroke="#232A22" />
            <text x={pad.l - 8} y={Y(v) + 3} textAnchor="end" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#899486">
              {v}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <text key={t} x={X(t)} y={H - 8} textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#899486">
            {t.toFixed(2)}
          </text>
        ))}
        <defs>
          <clipPath id="fan-fig-clip">
            <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} />
          </clipPath>
        </defs>
        <g clipPath="url(#fan-fig-clip)">
        {r.samples.map((s, i) => (
          <path key={i} d={`M${s.map((v, k) => `${X(r.times[k]).toFixed(1)},${Y(v).toFixed(1)}`).join("L")}`} fill="none" stroke="#E9EAE0" strokeOpacity="0.12" strokeWidth="0.8" />
        ))}
        <path d={area("p05", "p95")} fill="#D2F5A3" fillOpacity="0.07" stroke="#D2F5A3" strokeOpacity="0.4" strokeDasharray="3 3" strokeWidth="0.8" />
        <path d={area("p25", "p75")} fill="#D2F5A3" fillOpacity="0.1" />
        <path d={line("p50")} fill="none" stroke="#D2F5A3" strokeWidth="1.4" />
        <line x1={pad.l} x2={W - pad.r} y1={Y(100)} y2={Y(100)} stroke="#899486" strokeDasharray="1 3" />
        </g>
      </svg>
      <figcaption className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-[1fr_auto]">
        <p className="label normal-case leading-relaxed tracking-normal">
          FIG. 02 — 4,000 paths · S₀ = 100 · μ = 8 % · σ = 60 % · T = 1y · seed 7. Computed at build time by the same engine used in the terminal. Illustrative parameters, not a forecast.
        </p>
        <dl className="grid grid-cols-3 gap-6 text-right">
          {[
            ["Median", fmt.num(r.terminal.median, 1)],
            ["P(S_T < S₀)", fmt.pct(r.terminal.probBelowStart, 1)],
            ["VaR 95", fmt.pct(r.terminal.var95, 1)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="label">{k}</dt>
              <dd className="num mt-1 text-sm text-fg">{v}</dd>
            </div>
          ))}
        </dl>
      </figcaption>
    </figure>
  );
}
