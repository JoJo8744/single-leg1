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

  // x-axis range: see chartRange below. Then `points` spots evenly from low to high.
  const { low, high } = chartRange(S, K, breakevenAtExpiry(K, premium, type));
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

// The chart's x-axis range, in clean numbers. Returns low, high and the tick step.
// 1. Core: spot ±20%, stretched to include the strike and the breakeven.
// 2. Padding: 25% of the core width on each side, so the breakeven is never squeezed against an edge
//    (a breakeven at the core edge ends up 0.25 / 1.5 = 16.7% in from the chart edge).
// 3. Step: about 5 intervals, rounded UP to a "nice" number (1, 2 or 5 × a power of 10: … 5, 10, 20, 50 …).
// 4. Round low down and high up to whole steps, so the ticks land on clean numbers ($60, $80, … $160).
// 5. If rounding left the breakeven within 15% of an edge, add one more step on that side.
// Example: spot 100, strike 100, breakeven 140 -> core 80–140 -> padded 65–155 -> step 20 -> 60–160.
export function chartRange(S: number, K: number, breakeven: number): { low: number; high: number; step: number } {
  // A breakeven <= 0 (put with premium >= strike) isn't a real spot: treat it as 0.
  const be = Math.max(breakeven, 0);

  const coreLow = Math.min(S * 0.8, K, be);
  const coreHigh = Math.max(S * 1.2, K, be);
  const pad = (coreHigh - coreLow) * 0.25;

  const step = niceStep((coreHigh - coreLow + 2 * pad) / 5);
  // Spot can't go below 0. Near 0 that's the one case where the breakeven can sit closer to the edge.
  let low = Math.max(0, Math.floor((coreLow - pad) / step) * step);
  let high = Math.ceil((coreHigh + pad) / step) * step;

  // 5. Safety check: rounding can widen one side more than the other, which squeezes the breakeven
  //    toward the opposite edge. If it's within 15% of an edge, add one more step on that side.
  //    (Not below 0: near $0 the breakeven may stay closer to the left edge.)
  while (low > 0 && (be - low) / (high - low) < 0.15) low = Math.max(0, low - step);
  while ((high - be) / (high - low) < 0.15) high += step;

  return { low, high, step };
}

// Smallest "nice" number (1, 2 or 5 × a power of 10) that is >= raw. E.g. 18 -> 20, 34.5 -> 50, 0.3 -> 0.5.
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw)); // 18 -> 10, 0.3 -> 0.1
  for (const m of [1, 2, 5]) {
    if (m * power >= raw) return m * power;
  }
  return 10 * power;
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
