"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createRng } from "@/lib/engines/rng";
import { normInv } from "@/lib/engines/stats";

/**
 * Hero instrument: a log-price state space with a branching trajectory tree,
 * a cloud of GBM paths, analytic quantile envelopes, and the implied terminal
 * density. Everything drawn is computed from the model shown in the legend.
 */

const MU = 0.06;
const SIGMA = 0.55;
const STEPS = 96;
const PATHS = 140;
const DEPTH = 5;

const C = {
  grid: "rgba(48,56,46,0.55)",
  gridMinor: "rgba(48,56,46,0.22)",
  axis: "#30382E",
  text: "#899486",
  fg: "#E9EAE0",
  accent: "#D2F5A3",
};

interface Model {
  paths: Float64Array[]; // log returns per step
  tree: { t0: number; y0: number; t1: number; y1: number; pts: number[]; depth: number }[];
  nodes: { t: number; y: number; depth: number }[];
  terminals: number[];
}

function buildModel(seed: number): Model {
  const rng = createRng(seed);
  const dt = 1 / STEPS;
  const drift = (MU - 0.5 * SIGMA * SIGMA) * dt;
  const vol = SIGMA * Math.sqrt(dt);
  const paths: Float64Array[] = [];
  const terminals: number[] = [];
  for (let p = 0; p < PATHS; p++) {
    const a = new Float64Array(STEPS + 1);
    for (let k = 1; k <= STEPS; k++) a[k] = a[k - 1] + drift + vol * rng.normal();
    paths.push(a);
    terminals.push(a[STEPS]);
  }
  // Branching tree: each segment spans 1/(DEPTH+1) of the horizon and splits in two.
  const tree: Model["tree"] = [];
  const nodes: Model["nodes"] = [{ t: 0, y: 0, depth: 0 }];
  const segT = 1 / (DEPTH + 1);
  let frontier = [{ t: 0, y: 0 }];
  for (let d = 0; d <= DEPTH; d++) {
    const next: { t: number; y: number }[] = [];
    for (const f of frontier) {
      const kids = d === 0 ? 1 : 2;
      for (let c = 0; c < kids; c++) {
        const n = Math.round(segT * STEPS);
        const pts = [f.y];
        let y = f.y;
        for (let k = 0; k < n; k++) {
          y += drift + vol * rng.normal() * 0.9;
          pts.push(y);
        }
        tree.push({ t0: f.t, y0: f.y, t1: f.t + segT, y1: y, pts, depth: d });
        next.push({ t: f.t + segT, y });
        if (d < DEPTH) nodes.push({ t: f.t + segT, y, depth: d + 1 });
      }
    }
    frontier = next;
  }
  return { paths, tree, nodes, terminals };
}

export function HeroField() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed, setSeed] = useState(1729);
  const modelRef = useRef<Model>(buildModel(1729));
  const cursorRef = useRef<{ x: number; y: number } | null>(null);
  const progressRef = useRef(1);
  const [readout, setReadout] = useState<{ t: number; p05: number; p50: number; p95: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = wrap.clientWidth;
    const H = wrap.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const m = modelRef.current;
    const padL = 44;
    const padR = Math.max(104, W * 0.2);
    const padT = 40;
    const padB = 40;
    const x0 = padL;
    const x1 = W - padR;
    const yMid = padT + (H - padT - padB) * 0.52;
    const span = 3.1 * SIGMA;
    const yScale = (H - padT - padB) / 2 / span;
    const X = (t: number) => x0 + t * (x1 - x0);
    const Y = (v: number) => yMid - v * yScale;
    const prog = progressRef.current;

    // Grid
    ctx.lineWidth = 1;
    const minor = 16;
    ctx.strokeStyle = C.gridMinor;
    ctx.beginPath();
    for (let x = x0; x <= W; x += minor) {
      ctx.moveTo(Math.round(x) + 0.5, padT);
      ctx.lineTo(Math.round(x) + 0.5, H - padB);
    }
    for (let y = padT; y <= H - padB; y += minor) {
      ctx.moveTo(x0, Math.round(y) + 0.5);
      ctx.lineTo(W, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.strokeStyle = C.grid;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const x = Math.round(X(i / 10)) + 0.5;
      ctx.moveTo(x, padT);
      ctx.lineTo(x, H - padB);
    }
    for (let v = -3; v <= 3; v++) {
      const y = Math.round(Y(v * SIGMA)) + 0.5;
      ctx.moveTo(x0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    // Axes and tick labels
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(x0 + 0.5, padT);
    ctx.lineTo(x0 + 0.5, H - padB);
    ctx.moveTo(x0, H - padB + 0.5);
    ctx.lineTo(W, H - padB + 0.5);
    ctx.stroke();
    ctx.font = "10px 'IBM Plex Mono', monospace";
    ctx.fillStyle = C.text;
    ctx.textBaseline = "top";
    for (let i = 0; i <= 10; i += 2) {
      ctx.textAlign = "center";
      ctx.fillText((i / 10).toFixed(1), X(i / 10), H - padB + 8);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let v = -3; v <= 3; v++) {
      ctx.fillText(`${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}σ`, x0 - 8, Y(v * SIGMA));
    }

    // Path cloud
    const reveal = Math.max(1, Math.floor(prog * STEPS));
    ctx.strokeStyle = "rgba(233,234,224,0.075)";
    ctx.lineWidth = 1;
    for (const p of m.paths) {
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      for (let k = 1; k <= reveal; k++) ctx.lineTo(X(k / STEPS), Y(p[k]));
      ctx.stroke();
    }

    // Analytic quantile envelopes
    const env = (z: number) => (t: number) => (MU - 0.5 * SIGMA * SIGMA) * t + z * SIGMA * Math.sqrt(t);
    const levels: [number, number[]][] = [
      [normInv(0.95), [4, 4]],
      [normInv(0.75), [1, 3]],
      [0, []],
      [normInv(0.25), [1, 3]],
      [normInv(0.05), [4, 4]],
    ];
    for (const [z, dash] of levels) {
      const f = env(z);
      ctx.setLineDash(dash);
      ctx.strokeStyle = z === 0 ? C.accent : "rgba(210,245,163,0.55)";
      ctx.lineWidth = z === 0 ? 1.25 : 1;
      ctx.beginPath();
      for (let k = 0; k <= reveal; k++) {
        const t = k / STEPS;
        if (k === 0) ctx.moveTo(X(t), Y(f(t)));
        else ctx.lineTo(X(t), Y(f(t)));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Branching tree
    for (const seg of m.tree) {
      if (seg.t0 > prog) continue;
      const n = seg.pts.length - 1;
      const limit = Math.min(n, Math.ceil(((prog - seg.t0) / (seg.t1 - seg.t0)) * n));
      ctx.strokeStyle = `rgba(233,234,224,${0.85 - seg.depth * 0.1})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= limit; k++) {
        const t = seg.t0 + (k / n) * (seg.t1 - seg.t0);
        if (k === 0) ctx.moveTo(X(t), Y(seg.pts[k]));
        else ctx.lineTo(X(t), Y(seg.pts[k]));
      }
      ctx.stroke();
    }
    for (const nd of m.nodes) {
      if (nd.t > prog) continue;
      const s = nd.depth === 0 ? 7 : 5;
      ctx.fillStyle = "#101310";
      ctx.strokeStyle = nd.depth === 0 ? C.accent : C.fg;
      ctx.fillRect(X(nd.t) - s / 2, Y(nd.y) - s / 2, s, s);
      ctx.strokeRect(X(nd.t) - s / 2 + 0.5, Y(nd.y) - s / 2 + 0.5, s - 1, s - 1);
    }

    // Terminal density (analytic normal on log scale) + empirical histogram
    const dx = x1 + 18;
    const width = W - dx - 12;
    const m0 = MU - 0.5 * SIGMA * SIGMA;
    const pdf = (v: number) => Math.exp(-0.5 * ((v - m0) / SIGMA) ** 2);
    const bins = 28;
    const counts = new Array<number>(bins).fill(0);
    for (const v of m.terminals) {
      const b = Math.floor(((v + span) / (2 * span)) * bins);
      if (b >= 0 && b < bins) counts[b]++;
    }
    const maxC = Math.max(...counts, 1);
    const bh = (2 * span * yScale) / bins;
    ctx.fillStyle = "rgba(137,148,134,0.28)";
    for (let b = 0; b < bins; b++) {
      const v = -span + (b + 0.5) * (2 * span) / bins;
      const w = (counts[b] / maxC) * width * 0.78 * prog;
      ctx.fillRect(dx, Y(v) - bh / 2 + 1, w, Math.max(1, bh - 2));
    }
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const v = -span + (i / 120) * 2 * span;
      const px = dx + pdf(v) * width * 0.9 * prog;
      if (i === 0) ctx.moveTo(px, Y(v));
      else ctx.lineTo(px, Y(v));
    }
    ctx.stroke();
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(dx + 0.5, padT);
    ctx.lineTo(dx + 0.5, H - padB);
    ctx.stroke();

    // Labels
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "500 10px 'IBM Plex Mono', monospace";
    ctx.fillStyle = C.fg;
    ctx.fillText("PROBABILITY FIELD", x0, 18);
    ctx.fillStyle = C.text;
    ctx.font = "10px 'IBM Plex Mono', monospace";
    const narrow = W < 600;
    if (!narrow) ctx.fillText("FIG. 01 — log-price state space, t ∈ [0, 1]", x0, 31);
    ctx.textAlign = "left";
    ctx.fillText(narrow ? "MARKET" : "MARKET DISTRIBUTION", dx, 18);
    ctx.fillText(narrow ? "DISTRIBUTION" : "p(ln Sₜ / S₀)", dx, 31);
    ctx.save();
    ctx.translate(12, yMid);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("STATE SPACE · ln(S/S₀)", 0, 0);
    ctx.restore();
    ctx.textAlign = "right";
    ctx.fillText("TIME (years) →", x1, H - 8);

    // Crosshair
    const cur = cursorRef.current;
    if (cur && cur.x >= x0 && cur.x <= x1) {
      const t = (cur.x - x0) / (x1 - x0);
      ctx.strokeStyle = "rgba(210,245,163,0.6)";
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(Math.round(cur.x) + 0.5, padT);
      ctx.lineTo(Math.round(cur.x) + 0.5, H - padB);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const z of [normInv(0.05), 0, normInv(0.95)]) {
        const y = Y(env(z)(t));
        ctx.fillStyle = C.accent;
        ctx.fillRect(cur.x - 2, y - 2, 4, 4);
      }
    }
  }, []);

  // Rebuild + reveal animation on seed change
  useEffect(() => {
    modelRef.current = buildModel(seed);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      progressRef.current = 1;
      draw();
      return;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 1400;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      progressRef.current = 1 - Math.pow(1 - p, 3);
      draw();
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seed, draw]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    cursorRef.current = { x, y: e.clientY - r.top };
    const W = r.width;
    const x0 = 44;
    const x1 = W - Math.max(104, W * 0.2);
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      const q = (p: number) => 100 * Math.exp((MU - 0.5 * SIGMA * SIGMA) * t + normInv(p) * SIGMA * Math.sqrt(t));
      setReadout({ t, p05: q(0.05), p50: q(0.5), p95: q(0.95) });
    } else setReadout(null);
    requestAnimationFrame(draw);
  };
  const onLeave = () => {
    cursorRef.current = null;
    setReadout(null);
    requestAnimationFrame(draw);
  };

  return (
    <figure className="relative flex h-full flex-col">
      <div ref={wrapRef} className="relative min-h-[340px] flex-1">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block cursor-crosshair"
          role="img"
          aria-label="Probability field: branching log-price trajectories with analytic 5th, 25th, 50th, 75th and 95th percentile envelopes and the implied terminal distribution."
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          onClick={() => setSeed((s) => (Math.imul(s, 48271) >>> 0) % 2147483647 || 1)}
        />
      </div>
      <figcaption className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
        {[
          ["COMPUTATIONAL MODEL", "dS = μS dt + σS dW"],
          ["PARAMETERS", `μ ${MU.toFixed(2)} · σ ${SIGMA.toFixed(2)}`],
          [readout ? `t = ${readout.t.toFixed(2)}` : "P05 / P50 / P95", readout ? `${readout.p05.toFixed(0)} / ${readout.p50.toFixed(0)} / ${readout.p95.toFixed(0)}` : "hover the field"],
        ].map(([k, v]) => (
          <div key={k} className="bg-ink px-3 py-2.5">
            <div className="label text-[10px]">{k}</div>
            <div className="num mt-0.5 truncate text-[12px] text-fg">{v}</div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setSeed((s) => (Math.imul(s, 48271) >>> 0) % 2147483647 || 1)}
          className="group bg-ink px-3 py-2.5 text-left transition-colors hover:bg-ink-2"
        >
          <div className="label text-[10px]">SEED · click to redraw</div>
          <div className="num mt-0.5 text-[12px] text-accent">{seed}</div>
        </button>
      </figcaption>
    </figure>
  );
}
