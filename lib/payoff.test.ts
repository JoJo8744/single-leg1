import { describe, it, expect } from "vitest";
import { optionPrice } from "./blackScholes";
import { payoffData, breakevenAtExpiry } from "./payoff";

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

  it("spans spot −20% to +20% with 101 points", () => {
    expect(data.length).toBe(101);
    near(data[0].spot, 80, 1e-9);
    near(data[100].spot, 120, 1e-9);
  });

  it("max loss at expiry is the premium paid × 100", () => {
    for (const p of data.filter((p) => p.spot <= K)) {
      near(p.expiry!, -premium * 100, 1e-9);
    }
  });

  it("expiry P&L is 0 at the breakeven", () => {
    const be = breakevenAtExpiry(K, premium, "call");
    const [atBe] = payoffData({ ...longCall, S: be / 0.8, points: 2 }); // first point lands on the breakeven
    near(atBe.spot, be, 1e-9);
    near(atBe.expiry!, 0, 1e-9);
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

describe("invalid input never produces NaN", () => {
  it("T = 0: no NaN; where today exists it equals the expiry payoff", () => {
    // At T = 0 optionPrice gives intrinsic value when spot ≠ strike,
    // and NaN exactly at spot = strike (0 / 0 inside d1). That point's "today" must be left out.
    const data = payoffData({ ...longCall, T: 0 });
    expect(data.length).toBe(101);
    for (const p of data) {
      expect(Number.isFinite(p.expiry)).toBe(true);
      if (p.today !== undefined) near(p.today, p.expiry!, 1e-9);
    }
    const atStrike = payoffData({ ...longCall, T: 0, S: K / 0.8, points: 2 })[0]; // first point = K
    expect(atStrike.spot).toBe(K);
    expect(atStrike.today).toBeUndefined();
  });

  it("spot 0 or NaN gives no points", () => {
    expect(payoffData({ ...longCall, S: 0 })).toEqual([]);
    expect(payoffData({ ...longCall, S: NaN })).toEqual([]);
  });
});
