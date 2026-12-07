import { describe, expect, it } from "vitest";
import { alignedCorrelation, annualiseHourlyFunding, bookImbalance, logReturns, periodReturn, rollingVol, volRegime } from "@/lib/engines/marketStats";

describe("market statistics", () => {
  it("log returns", () => {
    const r = logReturns([100, 110, 99]);
    expect(r[0]).toBeCloseTo(Math.log(1.1), 12);
    expect(r[1]).toBeCloseTo(Math.log(0.9), 12);
  });
  it("rolling vol annualises with √365", () => {
    const r = [0.01, -0.01, 0.01, -0.01];
    const v = rollingVol(r, 4);
    expect(v[2]).toBeNull();
    const sd = Math.sqrt((4 * 0.0001) / 3);
    expect(v[3]).toBeCloseTo(sd * Math.sqrt(365), 12);
  });
  it("regime classification uses terciles", () => {
    const s = Array.from({ length: 30 }, (_, i) => i / 30);
    expect(volRegime(s)?.regime).toBe("high");
    expect(volRegime([...s].reverse())?.regime).toBe("low");
    expect(volRegime([0.1, 0.2])).toBeNull();
  });
  it("aligned correlation only uses common timestamps", () => {
    const a = [1, 2, 3, 4, 5].map((t) => ({ t, c: 100 * Math.exp(0.01 * t * (t % 2 ? 1 : -1)) }));
    const b = a.map((k) => ({ t: k.t, c: k.c * 2 }));
    const res = alignedCorrelation([a, [...b, { t: 99, c: 1 }]]);
    expect(res.observations).toBe(4);
    expect(res.matrix[0][1]).toBeCloseTo(1, 12);
  });
  it("period return", () => {
    expect(periodReturn([100, 105, 120], 2)).toBeCloseTo(0.2, 12);
    expect(periodReturn([100], 2)).toBeNull();
  });
  it("book imbalance", () => {
    const r = bookImbalance(
      [
        { px: 99, sz: 2 },
        { px: 90, sz: 100 },
      ],
      [{ px: 101, sz: 1 }],
      0.05,
    )!;
    expect(r.mid).toBe(100);
    expect(r.bidDepth).toBe(198);
    expect(r.askDepth).toBe(101);
    expect(r.imbalance).toBeCloseTo((198 - 101) / 299, 12);
  });
  it("funding annualisation", () => {
    expect(annualiseHourlyFunding(0.0000125)).toBeCloseTo(0.1095, 10);
  });
});
