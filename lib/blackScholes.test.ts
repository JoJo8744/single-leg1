import { describe, it, expect } from "vitest";
import {
  normCdf,
  optionPrice,
  delta,
  gamma,
  vega,
  theta,
  rho,
} from "./blackScholes";

// Helper: is `actual` within `tolerance` of `expected`?
function near(actual: number, expected: number, tolerance: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

// ─────────────────────────────────────────────────────────────
// 1. Textbook case: exact known answers
//    S=100, K=100, T=1 year, r=5%, sigma=20%
// ─────────────────────────────────────────────────────────────
describe("textbook case", () => {
  const [S, K, T, r, sigma] = [100, 100, 1, 0.05, 0.2];

  it("normal CDF", () => {
    near(normCdf(0), 0.5, 1e-6);
    near(normCdf(1), 0.8413447, 1e-6);
    near(normCdf(-1), 0.1586553, 1e-6);
    near(normCdf(1.96), 0.9750021, 1e-6);
  });

  it("prices", () => {
    near(optionPrice(S, K, T, r, sigma, "call"), 10.4506, 1e-4);
    near(optionPrice(S, K, T, r, sigma, "put"), 5.5735, 1e-4);
  });

  it("greeks", () => {
    near(delta(S, K, T, r, sigma, "call"), 0.6368, 1e-4);
    near(delta(S, K, T, r, sigma, "put"), -0.3632, 1e-4);
    near(gamma(S, K, T, r, sigma), 0.01876, 1e-5);
    near(vega(S, K, T, r, sigma), 0.3752, 1e-4);
    near(theta(S, K, T, r, sigma, "call"), -0.01757, 1e-5);
    near(theta(S, K, T, r, sigma, "put"), -0.00454, 1e-5);
    near(rho(S, K, T, r, sigma, "call"), 0.5323, 1e-4);
    near(rho(S, K, T, r, sigma, "put"), -0.4189, 1e-4);
  });
});

// ─────────────────────────────────────────────────────────────
// 2. Rules that must hold for ANY inputs (no broker needed)
// ─────────────────────────────────────────────────────────────
describe("rules that always hold", () => {
  // A spread of different situations: ATM, ITM, OTM, short and long dated
  const scenarios: [number, number, number, number, number][] = [
    [100, 100, 1, 0.05, 0.2],
    [156.135, 160, 30 / 365, 0.04, 0.555],
    [50, 70, 0.25, 0.03, 0.35],
    [200, 150, 2, 0.01, 0.8],
    [155.92, 160, 3 / 365, 0.04, 0.8641],
  ];

  it("put-call parity: C − P = S − K·e^(−rT)", () => {
    for (const [S, K, T, r, sigma] of scenarios) {
      const C = optionPrice(S, K, T, r, sigma, "call");
      const P = optionPrice(S, K, T, r, sigma, "put");
      near(C - P, S - K * Math.exp(-r * T), 1e-4);
    }
  });

  it("call delta − put delta = 1", () => {
    for (const [S, K, T, r, sigma] of scenarios) {
      near(delta(S, K, T, r, sigma, "call") - delta(S, K, T, r, sigma, "put"), 1, 1e-9);
    }
  });

  it("prices are positive and never NaN", () => {
    for (const [S, K, T, r, sigma] of scenarios) {
      for (const type of ["call", "put"] as const) {
        const p = optionPrice(S, K, T, r, sigma, type);
        expect(Number.isNaN(p)).toBe(false);
        expect(p).toBeGreaterThan(0);
      }
    }
  });

  it("long options have negative theta, positive gamma and vega", () => {
    for (const [S, K, T, r, sigma] of scenarios) {
      expect(theta(S, K, T, r, sigma, "call")).toBeLessThan(0);
      expect(gamma(S, K, T, r, sigma)).toBeGreaterThan(0);
      expect(vega(S, K, T, r, sigma)).toBeGreaterThan(0);
    }
  });

  it("deep ITM call: delta near 1, deep OTM call: delta near 0", () => {
    expect(delta(200, 100, 30 / 365, 0.04, 0.3, "call")).toBeGreaterThan(0.99);
    expect(delta(50, 100, 30 / 365, 0.04, 0.3, "call")).toBeLessThan(0.01);
  });

  it("deep ITM put: delta near −1", () => {
    expect(delta(50, 100, 30 / 365, 0.04, 0.3, "put")).toBeLessThan(-0.99);
  });

  it("more volatility = higher price", () => {
    const low = optionPrice(100, 100, 0.5, 0.04, 0.2, "call");
    const high = optionPrice(100, 100, 0.5, 0.04, 0.4, "call");
    expect(high).toBeGreaterThan(low);
  });
});

// ─────────────────────────────────────────────────────────────
// 3. Broker comparison: tastytrade, NVDA, 1 Dec 2026 ~15:28 CET
//    Ballpark only. Prints a side-by-side table so you can see the gaps.
//    Delta and theta are compared per contract (×100), like tastytrade.
// ─────────────────────────────────────────────────────────────
describe("tastytrade NVDA comparison", () => {
  const r = 0.04; // tastytrade doesn't show its rate; this is a guess

  const cases = [
    { name: "Dec 4 160C",  S: 155.92,  K: 160, days: 3.27,  sigma: 0.8641, type: "call", price: 3.375, delta: 41.5,   theta: -76.424, gamma: 0.03, vega: 0.06 },
    { name: "Dec 31 160C", S: 156.135, K: 160, days: 30, sigma: 0.555,  type: "call", price: 8.25,  delta: 47.75,  theta: -16.452, gamma: 0.02, vega: 0.18 },
    { name: "Dec 31 145P", S: 156.05,  K: 145, days: 30, sigma: 0.5669, type: "put",  price: 5.25,  delta: -28.88, theta: -14.43,  gamma: 0.01, vega: 0.15 },
    { name: "Dec 31 185C", S: 156.285, K: 185, days: 30, sigma: 0.543,  type: "call", price: 1.865, delta: 15.55,  theta: -9.614,  gamma: 0.01, vega: 0.11 },
  ] as const;

  const rows = cases.map((c) => {
    const T = c.days / 365;
    return {
      option: c.name,
      price: optionPrice(c.S, c.K, T, r, c.sigma, c.type),
      "tt price": c.price,
      delta: delta(c.S, c.K, T, r, c.sigma, c.type) * 100,
      "tt delta": c.delta,
      theta: theta(c.S, c.K, T, r, c.sigma, c.type) * 100,
      "tt theta": c.theta,
      gamma: gamma(c.S, c.K, T, r, c.sigma),
      "tt gamma": c.gamma,
      vega: vega(c.S, c.K, T, r, c.sigma),
      "tt vega": c.vega,
    };
  });

  it("prints the comparison table", () => {
    const rounded = rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([k, v]) => [k, typeof v === "number" ? Number(v.toFixed(3)) : v]),
      ),
    );
    console.table(rounded);
  });

  it("is in the right ballpark", () => {
    for (const row of rows) {
      near(row.price, row["tt price"], 0.25);                     // within 25 cents
      near(row.delta, row["tt delta"], 3);                        // within 3 delta per contract
      near(row.theta, row["tt theta"], Math.abs(row["tt theta"]) * 0.1); // within 10%
      near(row.gamma, row["tt gamma"], 0.01);                     // tastytrade rounds to 2 decimals
      near(row.vega, row["tt vega"], 0.01);
    }
  });
});
