// Wrapper around the owner's Black-Scholes engine that also handles expiry (T = 0).
// This is the ONLY file outside the tests that imports lib/blackScholes.ts.
// Everything in the app gets prices and Greeks from here.
//
// Same units as blackScholes.ts: per share, LONG position, T in years, r and sigma as decimals.

import { optionPrice, delta, gamma, theta, vega, rho } from "./blackScholes";

// null = not defined (shown as "—").
export type Quote = {
  price: number;
  delta: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  rho: number | null;
};

// Value at expiry: what you'd get by exercising right now.
export function intrinsicValue(S: number, K: number, type: "call" | "put"): number {
  return type === "call" ? Math.max(S - K, 0) : Math.max(K - S, 0);
}

// Price only (used for the "today" curve and the premium placeholder).
export function optionValue(S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put"): number {
  // T <= 0: expired. Black-Scholes divides by sqrt(T), so use intrinsic value instead.
  if (T <= 0) return intrinsicValue(S, K, type);
  return optionPrice(S, K, T, r, sigma, type);
}

// Price and all Greeks.
export function quote(S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put"): Quote {
  if (T <= 0) {
    // At expiry the option is either fully in (moves 1:1 with the stock) or worthless.
    let expiryDelta: number | null;
    if (S === K) {
      expiryDelta = null; // exactly at the money: undefined (jumps from 0 to ±1)
    } else {
      const inTheMoney = type === "call" ? S > K : S < K;
      expiryDelta = inTheMoney ? (type === "call" ? 1 : -1) : 0;
    }
    return {
      price: intrinsicValue(S, K, type),
      delta: expiryDelta,
      gamma: null,
      theta: null,
      vega: null,
      rho: null,
    };
  }

  return {
    price: optionPrice(S, K, T, r, sigma, type),
    delta: delta(S, K, T, r, sigma, type),
    gamma: gamma(S, K, T, r, sigma),
    theta: theta(S, K, T, r, sigma, type),
    vega: vega(S, K, T, r, sigma),
    rho: rho(S, K, T, r, sigma, type),
  };
}
