"use client";

import { useEffect, useRef, useState } from "react";

export const chartTheme = {
  grid: "#232A22",
  axis: "#30382E",
  tick: { fill: "#899486", fontSize: 10, fontFamily: "IBM Plex Mono, monospace" },
  accent: "#D2F5A3",
  fg: "#E9EAE0",
  muted: "#899486",
  warn: "#E8C37A",
  danger: "#E58A76",
};

export const tooltipStyle = {
  contentStyle: { background: "#171C17", border: "1px solid #30382E", borderRadius: 0, fontFamily: "IBM Plex Mono, monospace", fontSize: 11, color: "#E9EAE0" },
  labelStyle: { color: "#899486", marginBottom: 4 },
  itemStyle: { color: "#E9EAE0", padding: 0 },
  cursor: { stroke: "#30382E", fill: "rgba(210,245,163,0.04)" },
};

/** Measures a container's width, so custom SVG charts can render crisp at any size. */
export function useWidth<T extends HTMLElement>(initial = 640) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min];
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + 1e-9 * step; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

/** Diverging heatmap colour for values in [−1, 1]. */
export function divergingColor(v: number): string {
  const t = Math.max(-1, Math.min(1, v));
  if (t >= 0) return `rgba(210,245,163,${0.06 + 0.72 * t})`;
  return `rgba(229,138,118,${0.06 + 0.72 * -t})`;
}
