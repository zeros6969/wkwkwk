import { describe, expect, it } from "vitest";
import { buildAtlas, stretch, toPoint, unstretch, type PerpContext } from "@/lib/engines/atlas";

const ctx = (coin: string, mark: number, prev: number, funding: number, oi = 10, vol = 1e6): PerpContext => ({
  coin,
  markPx: mark,
  oraclePx: mark,
  funding,
  openInterest: oi,
  prevDayPx: prev,
  dayNtlVlm: vol,
  premium: null,
});

describe("atlas", () => {
  it("assigns compass quarters by direction and funding sign", () => {
    expect(toPoint(ctx("A", 110, 100, 0.0001))!.quarter).toBe("NE");
    expect(toPoint(ctx("B", 90, 100, 0.0001))!.quarter).toBe("NW");
    expect(toPoint(ctx("C", 110, 100, -0.0001))!.quarter).toBe("SE");
    expect(toPoint(ctx("D", 90, 100, -0.0001))!.quarter).toBe("SW");
  });

  it("annualises hourly funding", () => {
    expect(toPoint(ctx("A", 1, 1, 0.00001))!.fundingAnnual).toBeCloseTo(0.0876, 10);
  });

  it("drops invalid markets", () => {
    expect(toPoint(ctx("X", 0, 1, 0))).toBeNull();
  });

  it("stretch is invertible", () => {
    expect(unstretch(stretch(0.37, 0.02), 0.02)).toBeCloseTo(0.37, 12);
  });

  it("summarises OI shares and breadth", () => {
    const a = buildAtlas([ctx("A", 110, 100, 0.0001, 1), ctx("B", 90, 100, -0.0001, 3), ctx("C", 50, 100, 0, 1, 10)], { minVolumeUsd: 100 });
    expect(a.points.map((p) => p.coin)).toEqual(["A", "B"]);
    expect(a.oiShare.NE + a.oiShare.SW).toBeCloseTo(1, 12);
    expect(a.oiShare.SW).toBeCloseTo(270 / 380, 12);
    expect(a.breadth).toBe(0.5);
  });
});
