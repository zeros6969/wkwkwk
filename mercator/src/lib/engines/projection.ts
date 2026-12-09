/**
 * Market projection: turn a set of return series into a flat map.
 *
 * Mercator projected the globe onto a plane so that a constant compass bearing
 * is a straight line. Here we project the "shape" of a market onto a plane so
 * that assets that move together sit close together:
 *
 *   1. daily log returns, aligned on common timestamps
 *   2. Pearson correlation matrix
 *   3. correlation distance d = sqrt(2 (1 - rho))  (Euclidean for standardised series)
 *   4. classical multidimensional scaling to two dimensions
 *   5. average-linkage clustering on the same distances
 */

export interface Series {
  id: string;
  /** [timestamp, close] pairs, any order. */
  points: [number, number][];
}

export function logReturns(closes: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const a = closes[i - 1];
    const b = closes[i];
    if (a > 0 && b > 0) out.push(Math.log(b / a));
    else out.push(NaN);
  }
  return out;
}

/** Keep timestamps present in every series; return the aligned return matrix (one row per series). */
export function alignReturns(series: Series[]): { ids: string[]; returns: number[][]; timestamps: number[] } {
  if (series.length === 0) return { ids: [], returns: [], timestamps: [] };
  const maps = series.map((s) => new Map(s.points));
  let common = [...maps[0].keys()];
  for (const m of maps.slice(1)) common = common.filter((t) => m.has(t));
  common.sort((a, b) => a - b);
  const returns = maps.map((m) => logReturns(common.map((t) => m.get(t)!)));
  // Drop any time step where some series has an invalid return.
  const keep = returns[0].map((_, j) => returns.every((r) => Number.isFinite(r[j])));
  return {
    ids: series.map((s) => s.id),
    returns: returns.map((r) => r.filter((_, j) => keep[j])),
    timestamps: common.slice(1).filter((_, j) => keep[j]),
  };
}

export function mean(x: number[]): number {
  return x.reduce((a, b) => a + b, 0) / x.length;
}

export function std(x: number[]): number {
  const m = mean(x);
  return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1));
}

export function pearson(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 3) return NaN;
  let mx = 0,
    my = 0;
  for (let i = 0; i < n; i++) {
    mx += x[i];
    my += y[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0,
    sxx = 0,
    syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return NaN;
  return Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
}

export function correlationMatrix(returns: number[][]): number[][] {
  const n = returns.length;
  const C = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    C[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const r = pearson(returns[i], returns[j]);
      C[i][j] = C[j][i] = Number.isFinite(r) ? r : 0;
    }
  }
  return C;
}

export function correlationDistance(C: number[][]): number[][] {
  return C.map((row) => row.map((r) => Math.sqrt(Math.max(0, 2 * (1 - r)))));
}

function matVec(A: number[][], v: number[]): number[] {
  return A.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
}

function norm(v: number[]): number {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

/** Leading eigenpairs of a symmetric matrix by power iteration with deflation. */
export function topEigen(A: number[][], k: number, iters = 500): { values: number[]; vectors: number[][] } {
  const n = A.length;
  const M = A.map((r) => r.slice());
  const values: number[] = [];
  const vectors: number[][] = [];
  for (let e = 0; e < k; e++) {
    // Deterministic, non-degenerate start vector.
    let v = Array.from({ length: n }, (_, i) => 1 + ((i * 7919 + e * 104729) % 97) / 97);
    let nv = norm(v);
    v = v.map((x) => x / nv);
    let lambda = 0;
    for (let t = 0; t < iters; t++) {
      const w = matVec(M, v);
      nv = norm(w);
      if (nv < 1e-14) {
        lambda = 0;
        break;
      }
      const next = w.map((x) => x / nv);
      const diff = Math.min(norm(next.map((x, i) => x - v[i])), norm(next.map((x, i) => x + v[i])));
      v = next;
      const Mv = matVec(M, v);
      lambda = v.reduce((s, x, i) => s + x * Mv[i], 0);
      if (diff < 1e-10) break;
    }
    values.push(lambda);
    vectors.push(v);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M[i][j] -= lambda * v[i] * v[j];
  }
  return { values, vectors };
}

export interface MdsResult {
  coords: [number, number][];
  /** Share of total variance captured by each of the two axes. */
  explained: [number, number];
}

/** Classical (Torgerson) MDS of a distance matrix into two dimensions. */
export function classicalMds(D: number[][]): MdsResult {
  const n = D.length;
  if (n === 0) return { coords: [], explained: [0, 0] };
  if (n === 1) return { coords: [[0, 0]], explained: [1, 0] };
  const D2 = D.map((r) => r.map((d) => d * d));
  const rowMean = D2.map((r) => mean(r));
  const total = mean(rowMean);
  const B = D2.map((r, i) => r.map((d, j) => -0.5 * (d - rowMean[i] - rowMean[j] + total)));
  const trace = B.reduce((s, r, i) => s + r[i], 0);
  const { values, vectors } = topEigen(B, 2);
  const coords = Array.from({ length: n }, (_, i) => [0, 1].map((k) => vectors[k][i] * Math.sqrt(Math.max(0, values[k]))) as [number, number]);
  // Fix the sign so the map is stable between refreshes: the largest-|x| asset sits on the right.
  for (const k of [0, 1]) {
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(coords[i][k]) > Math.abs(coords[best][k])) best = i;
    if (coords[best][k] < 0) for (const c of coords) c[k] = -c[k];
  }
  const ex = (v: number) => (trace > 0 ? Math.max(0, v) / trace : 0);
  return { coords, explained: [ex(values[0]), ex(values[1])] };
}

/** Average-linkage agglomerative clustering into k groups. Returns a cluster index per item. */
export function averageLinkage(D: number[][], k: number): number[] {
  const n = D.length;
  let clusters: number[][] = Array.from({ length: n }, (_, i) => [i]);
  const dist = (a: number[], b: number[]) => {
    let s = 0;
    for (const i of a) for (const j of b) s += D[i][j];
    return s / (a.length * b.length);
  };
  while (clusters.length > Math.max(1, k)) {
    let bi = 0,
      bj = 1,
      bd = Infinity;
    for (let i = 0; i < clusters.length; i++)
      for (let j = i + 1; j < clusters.length; j++) {
        const d = dist(clusters[i], clusters[j]);
        if (d < bd) {
          bd = d;
          bi = i;
          bj = j;
        }
      }
    clusters[bi] = clusters[bi].concat(clusters[bj]);
    clusters = clusters.filter((_, i) => i !== bj);
  }
  // Number clusters by size, largest first, for stable colouring.
  clusters.sort((a, b) => b.length - a.length || Math.min(...a) - Math.min(...b));
  const label = new Array<number>(n).fill(0);
  clusters.forEach((c, ci) => c.forEach((i) => (label[i] = ci)));
  return label;
}

export interface ProjectionNode {
  id: string;
  x: number;
  y: number;
  cluster: number;
  /** Annualised volatility of daily log returns (365-day year: crypto trades every day). */
  vol: number;
  /** Most correlated other asset. */
  nearest: { id: string; rho: number } | null;
}

export interface Projection {
  nodes: ProjectionNode[];
  correlation: number[][];
  ids: string[];
  explained: [number, number];
  observations: number;
}

export function project(series: Series[], clusters = 4): Projection {
  const { ids, returns } = alignReturns(series);
  const observations = returns[0]?.length ?? 0;
  if (ids.length < 3 || observations < 10) throw new Error("Not enough overlapping history to build a projection.");
  const C = correlationMatrix(returns);
  const D = correlationDistance(C);
  const { coords, explained } = classicalMds(D);
  const labels = averageLinkage(D, Math.min(clusters, ids.length));
  const nodes = ids.map((id, i) => {
    let nearest: ProjectionNode["nearest"] = null;
    for (let j = 0; j < ids.length; j++) if (j !== i && (!nearest || C[i][j] > nearest.rho)) nearest = { id: ids[j], rho: C[i][j] };
    return { id, x: coords[i][0], y: coords[i][1], cluster: labels[i], vol: std(returns[i]) * Math.sqrt(365), nearest };
  });
  return { nodes, correlation: C, ids, explained, observations };
}
