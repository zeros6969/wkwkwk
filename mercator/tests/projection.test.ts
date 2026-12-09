import { describe, expect, it } from "vitest";
import { alignReturns, averageLinkage, classicalMds, correlationMatrix, pearson, project, topEigen, type Series } from "@/lib/engines/projection";

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
}

describe("projection", () => {
  it("pearson is 1 for identical series and -1 for mirrored", () => {
    const x = [1, 3, 2, 5, 4, 6];
    expect(pearson(x, x)).toBeCloseTo(1, 12);
    expect(pearson(x, x.map((v) => -v))).toBeCloseTo(-1, 12);
  });

  it("aligns on common timestamps only", () => {
    const a: Series = { id: "A", points: [[1, 10], [2, 11], [3, 12], [4, 13]] };
    const b: Series = { id: "B", points: [[2, 5], [3, 6], [4, 7], [5, 8]] };
    const r = alignReturns([a, b]);
    expect(r.timestamps).toEqual([3, 4]);
    expect(r.returns[0]).toHaveLength(2);
  });

  it("finds the eigenvalues of a diagonal matrix", () => {
    const { values } = topEigen([[5, 0, 0], [0, 2, 0], [0, 0, 1]], 2);
    expect(values[0]).toBeCloseTo(5, 6);
    expect(values[1]).toBeCloseTo(2, 6);
  });

  it("MDS reproduces distances of points that already lie in a plane", () => {
    const pts = [[0, 0], [3, 0], [0, 4], [3, 4], [1, 2]];
    const D = pts.map((p) => pts.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
    const { coords, explained } = classicalMds(D);
    for (let i = 0; i < pts.length; i++)
      for (let j = 0; j < pts.length; j++) expect(Math.hypot(coords[i][0] - coords[j][0], coords[i][1] - coords[j][1])).toBeCloseTo(D[i][j], 5);
    expect(explained[0] + explained[1]).toBeCloseTo(1, 6);
  });

  it("clusters two obvious groups apart", () => {
    const D = [
      [0, 1, 9, 9],
      [1, 0, 9, 9],
      [9, 9, 0, 1],
      [9, 9, 1, 0],
    ];
    const l = averageLinkage(D, 2);
    expect(l[0]).toBe(l[1]);
    expect(l[2]).toBe(l[3]);
    expect(l[0]).not.toBe(l[2]);
  });

  it("places correlated assets closer than uncorrelated ones", () => {
    const r = lcg(7);
    const n = 120;
    const f1 = Array.from({ length: n }, () => gauss(r));
    const f2 = Array.from({ length: n }, () => gauss(r));
    const mk = (id: string, f: number[], noise: number): Series => {
      let px = 100;
      return { id, points: f.map((v, t) => [t, (px *= Math.exp(0.02 * (v + noise * gauss(r))))] as [number, number]) };
    };
    const p = project([mk("A1", f1, 0.2), mk("A2", f1, 0.2), mk("B1", f2, 0.2), mk("B2", f2, 0.2), mk("C", f1.map((v, i) => v + f2[i]), 0.5)], 2);
    const at = (id: string) => p.nodes.find((x) => x.id === id)!;
    const d = (a: string, b: string) => Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y);
    expect(d("A1", "A2")).toBeLessThan(d("A1", "B1"));
    expect(d("B1", "B2")).toBeLessThan(d("B1", "A2"));
    expect(at("A1").cluster).toBe(at("A2").cluster);
    expect(at("A1").nearest?.id).toBe("A2");
    const C = correlationMatrix([[1, 2, 3], [3, 2, 1]]);
    expect(C[0][1]).toBeCloseTo(-1, 12);
  });

  it("refuses to project with too little history", () => {
    expect(() => project([{ id: "A", points: [[1, 1]] }, { id: "B", points: [[1, 1]] }, { id: "C", points: [[1, 1]] }])).toThrow();
  });
});
