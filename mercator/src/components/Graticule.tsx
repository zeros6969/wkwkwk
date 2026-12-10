"use client";

import { useEffect, useRef } from "react";

/**
 * A live Mercator graticule. Parallels are spaced by y = ln(tan(pi/4 + phi/2)),
 * Tissot circles grow by sec(phi) toward the poles, and a rhumb line (constant
 * compass bearing) is drawn as the straight line it becomes on this projection.
 */
const mercY = (phiDeg: number) => Math.log(Math.tan(Math.PI / 4 + (phiDeg * Math.PI) / 360));

export function Graticule({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(document.documentElement);
    const col = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    const C = {
      line: col("--color-line", "#2a3c4b"),
      line2: col("--color-line-2", "#1a2a37"),
      brass: col("--color-brass", "#d6aa52"),
      rhumb: col("--color-rhumb", "#d4694f"),
      teal: col("--color-teal", "#63b5b1"),
      muted: col("--color-muted", "#8c99a4"),
    };
    let raf = 0;
    let w = 0,
      h = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const maxLat = 80;
    const yMax = mercY(maxLat);
    const t0 = performance.now();

    const draw = (now: number) => {
      const t = reduce ? 0 : (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      const cy = h / 2;
      const sy = (h / 2 - 8) / yMax;
      const lonStep = 15;
      const pxPerDeg = (sy * Math.PI) / 180; // conformal: same scale on both axes at the equator
      const shift = (t * 6) % lonStep; // degrees of drift
      const x0 = w * 0.5;
      const toX = (lon: number) => x0 + (lon - shift) * pxPerDeg;
      const toY = (lat: number) => cy - mercY(lat) * sy;

      // Meridians.
      ctx.lineWidth = 1;
      const lonSpan = Math.ceil(w / 2 / pxPerDeg / lonStep + 2) * lonStep;
      for (let lon = -lonSpan; lon <= lonSpan; lon += lonStep) {
        const x = Math.round(toX(lon)) + 0.5;
        ctx.strokeStyle = lon % 90 === 0 ? C.line : C.line2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      // Parallels.
      for (let lat = -maxLat; lat <= maxLat; lat += 10) {
        const y = Math.round(toY(lat)) + 0.5;
        ctx.strokeStyle = lat === 0 ? C.line : C.line2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        if (lat % 20 === 0 && Math.abs(lat) < maxLat) {
          ctx.fillStyle = C.muted;
          ctx.globalAlpha = 0.55;
          ctx.font = "10px 'IBM Plex Mono', monospace";
          ctx.fillText(`${Math.abs(lat)}°${lat > 0 ? "N" : lat < 0 ? "S" : ""}`, 8, y - 4);
          ctx.globalAlpha = 1;
        }
      }
      // Tissot indicatrices: equal circles on the globe, inflated by sec(phi).
      const r0 = 3.2 * pxPerDeg;
      for (let lat = -60; lat <= 60; lat += 30) {
        const k = 1 / Math.cos((lat * Math.PI) / 180);
        for (let lon = -lonSpan; lon <= lonSpan; lon += 30) {
          const x = toX(lon + lonStep / 2);
          if (x < -40 || x > w + 40) continue;
          ctx.strokeStyle = C.teal;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(x, toY(lat), r0 * k, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      // Rhumb line: constant bearing, a straight line on Mercator.
      const bearing = (62 * Math.PI) / 180;
      const ax = w * 0.08,
        ay = h * 0.86;
      const dx = Math.sin(bearing),
        dy = -Math.cos(bearing);
      const len = Math.hypot(w, h);
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = C.rhumb;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + dx * len, ay + dy * len);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // The vessel.
      const along = reduce ? 0.45 : ((t * 0.035) % 1);
      const reach = Math.min((w - ax) / dx, ay / -dy);
      const px = ax + dx * reach * along,
        py = ay + dy * reach * along;
      ctx.fillStyle = C.brass;
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.brass;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(px, py, 9 + 3 * Math.sin(t * 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.rhumb;
      ctx.font = "10px 'IBM Plex Mono', monospace";
      ctx.fillText("RHUMB 062°", ax + 10, ay - 6);

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
