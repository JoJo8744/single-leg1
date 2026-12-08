import { describe, it, expect } from "vitest";
import { optionPrice } from "./blackScholes";
import { payoffData, breakevenAtExpiry, toPosition, maxProfitLoss, chartRange } from "./payoff";

// Helper: is `actual` within `tolerance` of `expected`?
function near(actual: number, expected: number, tolerance: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

// Spec defaults: S=100, K=100, IV 30%, 30 days, rate 4%
const [S, K, T, r, sigma] = [100, 100, 30 / 365, 0.04, 0.3];
const premium = optionPrice(S, K, T, r, sigma, "call"); // ≈ 3.59
const longCall = { S, K, T, r, sigma, type: "call" as const, premium, direction: 1 as const, quantity: 1 };

describe("breakeven at expiry", () => {
  it("call = strike + premium, put = strike − premium", () => {
    expect(breakevenAtExpiry(100, 3.5, "call")).toBe(103.5);
    expect(breakevenAtExpiry(100, 3.5, "put")).toBe(96.5);
  });
});

describe("payoff data, long 1 call", () => {
  const data = payoffData(longCall);

  it("defaults: 101 points from $60 to $140 (spot ±20%, padded, rounded to clean numbers)", () => {
    expect(data.length).toBe(101);
    expect(data[0].spot).toBe(60);
    near(data[100].spot, 140, 1e-9);
  });

  it("max loss at expiry is the premium paid × 100", () => {
    for (const p of data.filter((p) => p.spot <= K)) {
      near(p.expiry!, -premium * 100, 1e-9);
    }
  });

  it("expiry P&L is 0 at the breakeven", () => {
    const be = breakevenAtExpiry(K, premium, "call");
    // The breakeven falls between two points. Expiry P&L is a straight line there (above the strike),
    // so the line through the two neighbours must cross 0 exactly at the breakeven.
    const i = data.findIndex((p) => p.spot > be);
    const [a, b] = [data[i - 1], data[i]];
    const crossesZeroAt = a.spot + ((0 - a.expiry!) * (b.spot - a.spot)) / (b.expiry! - a.expiry!);
    near(crossesZeroAt, be, 1e-9);
    expect(a.expiry!).toBeLessThan(0); // loss just left of the breakeven
    expect(b.expiry!).toBeGreaterThan(0); // profit just right of it
  });

  it("today P&L is 0 at the current spot (premium = theoretical price)", () => {
    const atSpot = data[50]; // middle point = current spot
    near(atSpot.spot, S, 1e-9);
    near(atSpot.today!, 0, 1e-9);
  });
});

describe("short flips the sign", () => {
  it("every P&L value is the negative of the long one", () => {
    const long = payoffData(longCall);
    const short = payoffData({ ...longCall, direction: -1 });
    long.forEach((p, i) => {
      near(short[i].expiry!, -p.expiry!, 1e-9);
      near(short[i].today!, -p.today!, 1e-9);
    });
  });
});

describe("chart range (chartRange)", () => {
  it("defaults (spot 100, strike 100, breakeven 103.59): $60 to $140 in steps of $20", () => {
    expect(chartRange(100, 100, 103.59)).toEqual({ low: 60, high: 140, step: 20 });
  });

  it("long call, premium 40 (breakeven 140): $60 to $160, not ending at $145", () => {
    expect(chartRange(100, 100, 140)).toEqual({ low: 60, high: 160, step: 20 });
  });

  it("the breakeven is never in the outer 15% of the chart (unless the range hits $0)", () => {
    for (const type of ["call", "put"] as const) {
      for (const strike of [70, 100, 150]) {
        for (const prem of [1, 5, 20, 40, 80]) {
          const be = breakevenAtExpiry(strike, prem, type);
          const { low, high } = chartRange(100, strike, be);
          if (low === 0) continue; // spot cannot go below 0, so near $0 the breakeven may sit closer to the edge
          const position = (be - low) / (high - low); // 0 = left edge, 1 = right edge
          expect(position).toBeGreaterThanOrEqual(0.15);
          expect(position).toBeLessThanOrEqual(0.85);
        }
      }
    }
  });

  it("ends on whole steps, and the step is 1, 2 or 5 × a power of 10", () => {
    for (const [s, k, be] of [[100, 100, 103.59], [156.13, 160, 168.25], [3.2, 3, 3.4], [1000000, 900000, 870000]]) {
      const { low, high, step } = chartRange(s, k, be);
      near(low / step, Math.round(low / step), 1e-9);
      near(high / step, Math.round(high / step), 1e-9);
      const leading = step / 10 ** Math.floor(Math.log10(step)); // e.g. 20 -> 2, 0.5 -> 5
      expect([1, 2, 5]).toContain(Math.round(leading));
    }
  });

  it("never goes below 0 (put with premium above the strike, breakeven −50)", () => {
    expect(chartRange(100, 100, -50).low).toBe(0);
    expect(payoffData({ ...longCall, type: "put", premium: 150 })[0].spot).toBe(0);
  });

  it("payoffData uses it: first point = low, last point = high", () => {
    const data = payoffData({ ...longCall, premium: 40 });
    expect(data[0].spot).toBe(60);
    near(data[data.length - 1].spot, 160, 1e-9);
  });
});

describe("invalid input never produces NaN", () => {
  it("T = 0: today equals expiry at every one of the 101 points, with no gaps", () => {
    // lib/pricing.ts uses intrinsic value at T = 0, including exactly at the strike.
    const data = payoffData({ ...longCall, T: 0 });
    expect(data.length).toBe(101);
    for (const p of data) {
      expect(Number.isFinite(p.expiry)).toBe(true);
      expect(Number.isFinite(p.today)).toBe(true);
      near(p.today!, p.expiry!, 1e-9);
    }
    const atStrike = data[50]; // spot = strike here, so the middle point is exactly K
    expect(atStrike.spot).toBe(K);
    near(atStrike.today!, atStrike.expiry!, 1e-9);
  });

  it("spot 0 or NaN gives no points", () => {
    expect(payoffData({ ...longCall, S: 0 })).toEqual([]);
    expect(payoffData({ ...longCall, S: NaN })).toEqual([]);
  });
});

describe("toPosition", () => {
  it("per share × 100 × quantity × direction", () => {
    expect(toPosition(0.5, 2, 1)).toBe(100);
    expect(toPosition(0.5, 2, -1)).toBe(-100);
    expect(toPosition(-0.0624, 1, -1)).toBeCloseTo(6.24, 10); // short theta turns positive
  });
});

describe("max profit / max loss (2 contracts, premium 3, strike 100)", () => {
  it("long call", () => {
    expect(maxProfitLoss(100, 3, "call", 1, 2)).toEqual({ maxProfit: Infinity, maxLoss: 600 });
  });
  it("short call", () => {
    expect(maxProfitLoss(100, 3, "call", -1, 2)).toEqual({ maxProfit: 600, maxLoss: Infinity });
  });
  it("long put", () => {
    expect(maxProfitLoss(100, 3, "put", 1, 2)).toEqual({ maxProfit: 19400, maxLoss: 600 });
  });
  it("short put", () => {
    expect(maxProfitLoss(100, 3, "put", -1, 2)).toEqual({ maxProfit: 600, maxLoss: 19400 });
  });
});

describe("payoff data, long 1 put", () => {
  it("max loss at expiry is the premium paid × 100 for spots at or above the strike", () => {
    const putPremium = optionPrice(S, K, T, r, sigma, "put");
    const data = payoffData({ ...longCall, type: "put", premium: putPremium });
    for (const p of data.filter((p) => p.spot >= K)) {
      near(p.expiry!, -putPremium * 100, 1e-9);
    }
  });
});
