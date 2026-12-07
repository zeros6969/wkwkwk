/**
 * Deterministic pseudo-random number generation.
 *
 * mulberry32 is a small, fast 32-bit generator with good statistical quality
 * for research workloads (it is NOT cryptographically secure). Normal deviates
 * are produced with the Marsaglia polar method. Every engine that needs
 * randomness takes a seed so that results are exactly reproducible.
 */

export interface Rng {
  /** Uniform on [0, 1). */
  next(): number;
  /** Standard normal N(0, 1). */
  normal(): number;
  readonly seed: number;
}

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) return 0;
  return Math.trunc(Math.abs(seed)) >>> 0;
}

export function createRng(seed: number): Rng {
  let state = normalizeSeed(seed) || 0x9e3779b9;
  let spare: number | null = null;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const normal = (): number => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    let u = 0;
    let v = 0;
    let s = 0;
    do {
      u = next() * 2 - 1;
      v = next() * 2 - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);
    const m = Math.sqrt((-2 * Math.log(s)) / s);
    spare = v * m;
    return u * m;
  };

  return { next, normal, seed: normalizeSeed(seed) };
}
