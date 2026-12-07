/**
 * Contagion Engine — linear stress propagation on a protocol dependency graph.
 *
 * A transparent, deliberately simple model in the spirit of DebtRank
 * (Battiston et al., 2012; Bardoscia et al., 2015):
 *
 *   h_i ∈ [0, 1]      relative loss of node i's capital buffer (1 = exhausted)
 *   E_ij ≥ 0          exposure of node i to node j (value i loses if j is fully impaired)
 *   R ∈ [0, 1]        recovery rate on impaired exposures
 *   Λ_ij = (1 − R) · E_ij / C_i       impact matrix, C_i = capital buffer of i
 *
 *   h_i(0)   = min(1, s · V_i / C_i)   initial shock: collateral price shock s on volatile collateral V_i
 *   h_i(t+1) = min(1, h_i(t) + Σ_j Λ_ij · (h_j(t) − h_j(t−1)))
 *
 * Only *new* distress is propagated each round, so losses are not double
 * counted. The iteration is monotone and bounded, hence it converges.
 */

export interface ContagionNode {
  id: string;
  label: string;
  /** Category tag, purely descriptive. */
  kind: string;
  /** Capital buffer C_i (loss-absorbing equity / reserves). */
  capital: number;
  /** Volatile collateral held, V_i, exposed to the collateral shock. */
  collateral: number;
  /** Layout position in a unit square, used for rendering. */
  x: number;
  y: number;
}

export interface ContagionEdge {
  /** The exposed node (bears the loss). */
  from: string;
  /** The node it is exposed to. */
  to: string;
  exposure: number;
}

export interface ContagionParams {
  nodes: ContagionNode[];
  edges: ContagionEdge[];
  /** Collateral price shock, decimal (0.3 = −30 %). */
  shock: number;
  /** Recovery rate on impaired exposures. */
  recovery: number;
  /** Exposure multiplier applied to all edges (stress scenario lever). */
  exposureScale: number;
  maxRounds?: number;
  tolerance?: number;
  /** Optional explicit initial distress vector, overriding the collateral shock. */
  initial?: number[];
}

export interface ContagionResult {
  /** h per round; rounds[0] is the initial shock. */
  rounds: number[][];
  final: number[];
  defaulted: boolean[];
  /** Capital lost per node at the end. */
  losses: number[];
  totalCapital: number;
  totalLoss: number;
  /** Loss from the direct shock alone. */
  directLoss: number;
  /** Additional loss produced by propagation. */
  contagionLoss: number;
  /** Capital-weighted systemic impact Σ v_i h_i, v_i = C_i / ΣC. */
  systemicImpact: number;
  converged: boolean;
  impact: number[][];
}

export function impactMatrix(nodes: ContagionNode[], edges: ContagionEdge[], recovery: number, scale: number): number[][] {
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const L = nodes.map(() => new Array<number>(nodes.length).fill(0));
  for (const e of edges) {
    const i = idx.get(e.from);
    const j = idx.get(e.to);
    if (i === undefined || j === undefined || i === j) continue;
    const c = nodes[i].capital;
    L[i][j] += c > 0 ? ((1 - recovery) * e.exposure * scale) / c : 0;
  }
  return L;
}

export function propagate(p: ContagionParams): ContagionResult {
  const { nodes, edges, shock, recovery, exposureScale } = p;
  const maxRounds = p.maxRounds ?? 50;
  const tol = p.tolerance ?? 1e-9;
  const n = nodes.length;
  const L = impactMatrix(nodes, edges, recovery, exposureScale);
  const h0 = p.initial
    ? p.initial.map((v) => Math.max(0, Math.min(1, v)))
    : nodes.map((node) => (node.capital > 0 ? Math.min(1, (shock * node.collateral) / node.capital) : 1));
  const rounds: number[][] = [h0];
  let prev = new Array<number>(n).fill(0);
  let cur = h0.slice();
  let converged = false;
  for (let t = 0; t < maxRounds; t++) {
    const next = cur.slice();
    let change = 0;
    for (let i = 0; i < n; i++) {
      let add = 0;
      for (let j = 0; j < n; j++) add += L[i][j] * (cur[j] - prev[j]);
      next[i] = Math.min(1, cur[i] + add);
      change = Math.max(change, Math.abs(next[i] - cur[i]));
    }
    prev = cur;
    cur = next;
    if (change < tol) {
      converged = true;
      break;
    }
    rounds.push(cur.slice());
  }
  const totalCapital = nodes.reduce((s, x) => s + x.capital, 0);
  const losses = cur.map((h, i) => h * nodes[i].capital);
  const totalLoss = losses.reduce((s, x) => s + x, 0);
  const directLoss = h0.reduce((s, h, i) => s + h * nodes[i].capital, 0);
  return {
    rounds,
    final: cur,
    defaulted: cur.map((h) => h >= 1 - 1e-12),
    losses,
    totalCapital,
    totalLoss,
    directLoss,
    contagionLoss: totalLoss - directLoss,
    systemicImpact: totalCapital > 0 ? totalLoss / totalCapital : 0,
    converged,
    impact: L,
  };
}

/**
 * Systemic importance: capital lost by all *other* nodes if node j alone is
 * fully impaired (h_j(0) = 1, all others 0).
 */
export function systemicImportance(p: Omit<ContagionParams, "initial" | "shock">): { id: string; label: string; lossToOthers: number; share: number; impaired: number }[] {
  const total = p.nodes.reduce((s, n) => s + n.capital, 0);
  return p.nodes.map((n, j) => {
    const r = propagate({ ...p, shock: 0, initial: p.nodes.map((_, i) => (i === j ? 1 : 0)) });
    const others = r.totalLoss - n.capital;
    return { id: n.id, label: n.label, lossToOthers: others, share: total - n.capital > 0 ? others / (total - n.capital) : 0, impaired: r.defaulted.filter((d, i) => d && i !== j).length };
  });
}

/** Illustrative network. Generic archetypes — not real protocols, not real balances. */
export const ILLUSTRATIVE_NETWORK: { nodes: ContagionNode[]; edges: ContagionEdge[] } = {
  nodes: [
    { id: "lend-a", label: "Lending Market A", kind: "lending", capital: 120, collateral: 220, x: 0.22, y: 0.28 },
    { id: "lend-b", label: "Lending Market B", kind: "lending", capital: 60, collateral: 120, x: 0.2, y: 0.74 },
    { id: "stable", label: "Collateralised Stablecoin", kind: "stablecoin", capital: 90, collateral: 150, x: 0.5, y: 0.5 },
    { id: "dex", label: "AMM Liquidity Venue", kind: "dex", capital: 70, collateral: 90, x: 0.52, y: 0.12 },
    { id: "perp", label: "Perpetuals Venue", kind: "derivatives", capital: 80, collateral: 80, x: 0.8, y: 0.26 },
    { id: "lst", label: "Liquid Staking Token", kind: "staking", capital: 150, collateral: 40, x: 0.82, y: 0.72 },
    { id: "vault", label: "Yield Aggregator", kind: "vault", capital: 35, collateral: 30, x: 0.5, y: 0.88 },
  ],
  edges: [
    { from: "lend-a", to: "stable", exposure: 45 },
    { from: "lend-a", to: "lst", exposure: 60 },
    { from: "lend-b", to: "stable", exposure: 30 },
    { from: "lend-b", to: "lend-a", exposure: 20 },
    { from: "stable", to: "lend-a", exposure: 40 },
    { from: "stable", to: "lst", exposure: 35 },
    { from: "dex", to: "stable", exposure: 30 },
    { from: "perp", to: "stable", exposure: 25 },
    { from: "perp", to: "dex", exposure: 15 },
    { from: "vault", to: "lend-a", exposure: 18 },
    { from: "vault", to: "lend-b", exposure: 14 },
    { from: "vault", to: "lst", exposure: 10 },
    { from: "lst", to: "perp", exposure: 12 },
  ],
};
