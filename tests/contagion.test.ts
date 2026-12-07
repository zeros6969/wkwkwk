import { describe, expect, it } from "vitest";
import { ILLUSTRATIVE_NETWORK, propagate, type ContagionNode } from "@/lib/engines/contagion";

const node = (id: string, capital: number, collateral: number): ContagionNode => ({ id, label: id, kind: "x", capital, collateral, x: 0, y: 0 });

describe("contagion propagation", () => {
  it("produces no loss without a shock", () => {
    const r = propagate({ ...ILLUSTRATIVE_NETWORK, shock: 0, recovery: 0.4, exposureScale: 1 });
    expect(r.totalLoss).toBe(0);
    expect(r.converged).toBe(true);
  });
  it("propagates linearly along a chain", () => {
    // B is exposed 50 to A; A loses 40 % of capital → B loses 0.4·50 = 20 of 100 → h_B = 0.2
    const r = propagate({
      nodes: [node("A", 100, 200), node("B", 100, 0)],
      edges: [{ from: "B", to: "A", exposure: 50 }],
      shock: 0.2,
      recovery: 0,
      exposureScale: 1,
    });
    expect(r.final[0]).toBeCloseTo(0.4, 12);
    expect(r.final[1]).toBeCloseTo(0.2, 12);
    expect(r.contagionLoss).toBeCloseTo(20, 9);
  });
  it("applies the recovery rate", () => {
    const r = propagate({
      nodes: [node("A", 100, 500), node("B", 100, 0)],
      edges: [{ from: "B", to: "A", exposure: 80 }],
      shock: 0.2,
      recovery: 0.5,
      exposureScale: 1,
    });
    expect(r.final[0]).toBe(1);
    expect(r.defaulted[0]).toBe(true);
    expect(r.final[1]).toBeCloseTo(0.4, 12);
  });
  it("is bounded in [0,1] and monotone in the shock", () => {
    const lo = propagate({ ...ILLUSTRATIVE_NETWORK, shock: 0.1, recovery: 0.3, exposureScale: 1 });
    const hi = propagate({ ...ILLUSTRATIVE_NETWORK, shock: 0.4, recovery: 0.3, exposureScale: 1 });
    for (let i = 0; i < lo.final.length; i++) {
      expect(lo.final[i]).toBeGreaterThanOrEqual(0);
      expect(hi.final[i]).toBeLessThanOrEqual(1);
      expect(hi.final[i]).toBeGreaterThanOrEqual(lo.final[i] - 1e-12);
    }
    expect(hi.totalLoss).toBeGreaterThan(lo.totalLoss);
  });
  it("does not double count losses in cycles", () => {
    const r = propagate({
      nodes: [node("A", 100, 100), node("B", 100, 0)],
      edges: [
        { from: "A", to: "B", exposure: 10 },
        { from: "B", to: "A", exposure: 10 },
      ],
      shock: 0.1,
      recovery: 0,
      exposureScale: 1,
    });
    // geometric series: h_A = 0.1 / (1 − 0.01), h_B = 0.1·h_A
    expect(r.final[0]).toBeCloseTo(0.1 / 0.99, 8);
    expect(r.final[1]).toBeCloseTo(0.01 / 0.99, 8);
  });
});

import { systemicImportance } from "@/lib/engines/contagion";
describe("systemic importance", () => {
  it("equals direct exposure loss for a one-edge network", () => {
    const res = systemicImportance({
      nodes: [node("A", 100, 0), node("B", 100, 0)],
      edges: [{ from: "B", to: "A", exposure: 30 }],
      recovery: 0,
      exposureScale: 1,
    });
    expect(res[0].lossToOthers).toBeCloseTo(30, 9);
    expect(res[1].lossToOthers).toBeCloseTo(0, 9);
  });
});
