/** Small dense linear-algebra helpers (row-major number[][]). */

export type Matrix = number[][];
export type Vector = number[];

export function dot(a: Vector, b: Vector): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function matVec(m: Matrix, v: Vector): Vector {
  return m.map((row) => dot(row, v));
}

export function quadForm(m: Matrix, v: Vector): number {
  return dot(v, matVec(m, v));
}

/** Σ = D·R·D with D = diag(σ). */
export function covarianceFromCorrelation(sigma: Vector, corr: Matrix): Matrix {
  return sigma.map((si, i) => sigma.map((sj, j) => si * sj * corr[i][j]));
}

/**
 * Cholesky decomposition Σ = L·Lᵀ. Returns null when the matrix is not
 * (numerically) positive definite — callers must surface that to the user.
 */
export function cholesky(m: Matrix, eps = 1e-12): Matrix | null {
  const n = m.length;
  const L: Matrix = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= eps) return null;
        L[i][i] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

export function isSymmetric(m: Matrix, tol = 1e-9): boolean {
  for (let i = 0; i < m.length; i++) for (let j = 0; j < i; j++) if (Math.abs(m[i][j] - m[j][i]) > tol) return false;
  return true;
}

/** Largest eigenvalue of a symmetric PSD matrix by power iteration. */
export function maxEigenvalue(m: Matrix, iters = 200): number {
  const n = m.length;
  let v = new Array<number>(n).fill(1 / Math.sqrt(n));
  let lambda = 0;
  for (let k = 0; k < iters; k++) {
    const w = matVec(m, v);
    const norm = Math.sqrt(dot(w, w));
    if (norm === 0) return 0;
    v = w.map((x) => x / norm);
    lambda = norm;
  }
  return lambda;
}
