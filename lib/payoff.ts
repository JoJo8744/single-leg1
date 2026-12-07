// Payoff calculations for the chart (step 9).
// Pure math, no React. Uses lib/pricing.ts (Black-Scholes, or intrinsic at expiry) for the "today" curve.
//
// Units: S, K, premium in dollars per share; T in years; r and sigma as decimals.
// Output P&L is per POSITION: × 100 shares × quantity × direction (+1 long, −1 short).

// Relative import (not "@/lib/...") so Vitest can find it without extra config.
import { optionValue, intrinsicValue } from "./pricing";

// Per share -> per position (SPEC: × 100 shares × quantity × +1 long / −1 short).
// This is the ONLY place that multiplies by 100 × quantity × direction. Reuse it everywhere.
export function toPosition(perShare: number, quantity: number, direction: 1 | -1): number {
  return perShare * 100 * quantity * direction;
}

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

  // x-axis: spot − 20% to spot + 20% in equal steps.
  const low = S * 0.8;
  const high = S * 1.2;
  const step = (high - low) / (points - 1);

  const data: PayoffPoint[] = [];

  for (let i = 0; i < points; i++) {
    const s = low + i * step;

    // At expiry the option is worth only its intrinsic value.
    const expiry = toPosition(intrinsicValue(s, K, type) - premium, quantity, direction);

    // Today: Black-Scholes value at this spot, same K, T, r, sigma (intrinsic when T = 0).
    const today = toPosition(optionValue(s, K, T, r, sigma, type) - premium, quantity, direction);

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

// Max profit and max loss at expiry, per position, both as POSITIVE amounts.
// Infinity means "Unlimited" (the UI shows the word).
//   long call:  profit Unlimited,        loss premium
//   short call: profit premium,          loss Unlimited
//   long put:   profit K − premium,      loss premium     (best case: stock goes to 0)
//   short put:  profit premium,          loss K − premium (worst case: stock goes to 0)
export function maxProfitLoss(
  K: number,
  premium: number,
  type: "call" | "put",
  direction: 1 | -1,
  quantity: number,
): { maxProfit: number; maxLoss: number } {
  // Positive amounts, so direction is +1 here; the side only decides WHICH amount is which.
  const premiumTotal = toPosition(premium, quantity, 1);
  const strikeMinusPremiumTotal = toPosition(K - premium, quantity, 1);

  if (type === "call") {
    return direction === 1
      ? { maxProfit: Infinity, maxLoss: premiumTotal }
      : { maxProfit: premiumTotal, maxLoss: Infinity };
  } else {
    return direction === 1
      ? { maxProfit: strikeMinusPremiumTotal, maxLoss: premiumTotal }
      : { maxProfit: premiumTotal, maxLoss: strikeMinusPremiumTotal };
  }
}
