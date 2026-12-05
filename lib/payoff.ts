// Payoff calculations for the chart (step 9).
// Pure math, no React. Uses the owner's optionPrice for the "today" curve.
//
// Units: S, K, premium in dollars per share; T in years; r and sigma as decimals.
// Output P&L is per POSITION: × 100 shares × quantity × direction (+1 long, −1 short).

// Relative import (not "@/lib/...") so Vitest can find it without extra config.
import { optionPrice } from "./blackScholes";

// One point on the chart. expiry/today are left out (undefined) when they can't be calculated,
// so the chart simply skips them instead of drawing NaN.
export type PayoffPoint = {
  spot: number;
  expiry?: number;
  today?: number;
};

export function payoffData(params: {
  S: number;
  K: number;
  T: number;
  r: number;
  sigma: number;
  type: "call" | "put";
  premium: number; // per share: paid (long) or received (short)
  direction: 1 | -1; // +1 long, −1 short
  quantity: number; // number of contracts
  points?: number; // how many spots to calculate, default 101
}): PayoffPoint[] {
  const { S, K, T, r, sigma, type, premium, direction, quantity } = params;
  const points = params.points ?? 101; // ?? means "use 101 if points wasn't given"

  // No sensible spot range without a valid spot.
  if (!Number.isFinite(S) || S <= 0) return [];

  // Per share -> per position, in one place (SPEC: × 100 × quantity × ±1).
  const multiplier = 100 * quantity * direction;

  // x-axis: spot − 20% to spot + 20% in equal steps.
  const low = S * 0.8;
  const high = S * 1.2;
  const step = (high - low) / (points - 1);

  const data: PayoffPoint[] = [];

  for (let i = 0; i < points; i++) {
    const s = low + i * step;

    // At expiry the option is worth only its intrinsic value.
    const intrinsic = type === "call" ? Math.max(s - K, 0) : Math.max(K - s, 0);
    const expiry = (intrinsic - premium) * multiplier;

    // Today: Black-Scholes value at this spot, same K, T, r, sigma.
    const today = (optionPrice(s, K, T, r, sigma, type) - premium) * multiplier;

    const point: PayoffPoint = { spot: s };
    if (Number.isFinite(expiry)) point.expiry = expiry;
    if (Number.isFinite(today)) point.today = today;

    // Skip the point entirely if neither curve has a value here.
    if (point.expiry !== undefined || point.today !== undefined) {
      data.push(point);
    }
  }

  return data;
}

// Spot at expiry where P&L = 0. Same for long and short, and for any quantity.
export function breakevenAtExpiry(K: number, premium: number, type: "call" | "put"): number {
  return type === "call" ? K + premium : K - premium;
}
