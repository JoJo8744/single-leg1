import { describe, it, expect } from "vitest";
import { optionPrice, delta, gamma, theta, vega, rho } from "./blackScholes";
import { quote, optionValue, intrinsicValue } from "./pricing";

describe("before expiry (T > 0): exactly the Black-Scholes engine", () => {
  const [S, K, T, r, sigma] = [156.135, 160, 30 / 365, 0.04, 0.555];

  it("price and every Greek match blackScholes.ts, for a call and a put", () => {
    for (const type of ["call", "put"] as const) {
      expect(quote(S, K, T, r, sigma, type)).toEqual({
        price: optionPrice(S, K, T, r, sigma, type),
        delta: delta(S, K, T, r, sigma, type),
        gamma: gamma(S, K, T, r, sigma),
        theta: theta(S, K, T, r, sigma, type),
        vega: vega(S, K, T, r, sigma),
        rho: rho(S, K, T, r, sigma, type),
      });
      expect(optionValue(S, K, T, r, sigma, type)).toBe(optionPrice(S, K, T, r, sigma, type));
    }
  });
});

describe("at expiry (T = 0)", () => {
  const [T, r, sigma] = [0, 0.04, 0.3];

  it("price is intrinsic value: call max(S − K, 0), put max(K − S, 0)", () => {
    expect(optionValue(105, 100, T, r, sigma, "call")).toBe(5);
    expect(optionValue(95, 100, T, r, sigma, "call")).toBe(0);
    expect(optionValue(95, 100, T, r, sigma, "put")).toBe(5);
    expect(optionValue(105, 100, T, r, sigma, "put")).toBe(0);
    expect(intrinsicValue(100, 100, "call")).toBe(0);
  });

  it("price at spot = strike is 0, not NaN", () => {
    expect(quote(100, 100, T, r, sigma, "call").price).toBe(0);
  });

  it("delta: 1 for an ITM call, -1 for an ITM put, 0 when OTM", () => {
    expect(quote(105, 100, T, r, sigma, "call").delta).toBe(1);
    expect(quote(95, 100, T, r, sigma, "put").delta).toBe(-1);
    expect(quote(95, 100, T, r, sigma, "call").delta).toBe(0);
    expect(quote(105, 100, T, r, sigma, "put").delta).toBe(0);
  });

  it("delta is null exactly at the money", () => {
    expect(quote(100, 100, T, r, sigma, "call").delta).toBeNull();
    expect(quote(100, 100, T, r, sigma, "put").delta).toBeNull();
  });

  it("gamma, theta, vega and rho are null", () => {
    const q = quote(105, 100, T, r, sigma, "call");
    expect([q.gamma, q.theta, q.vega, q.rho]).toEqual([null, null, null, null]);
  });
});
