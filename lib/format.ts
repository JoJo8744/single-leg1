// The ONE function that turns a number into text for the screen.
// Rounding happens here only (the math stays at full precision).

// formatNumber(3.59113, 2)         -> "3.59"
// formatNumber(-359.11, 2, "$")    -> "-$359.11"  (sign goes before the prefix)
// formatNumber(-0.0001, 2)         -> "0.00"      (never "-0.00")
// formatNumber(NaN / Infinity / null, ...) -> "—"
export function formatNumber(x: number | null, decimals: number, prefix = ""): string {
  if (x === null || !Number.isFinite(x)) return "—";

  // Round to the display precision FIRST...
  let rounded = Number(x.toFixed(decimals));

  // ...then turn -0 into 0. A tiny negative like -0.0001 rounds to -0, which would print as "-0.00".
  // (-0 === 0 is true in JavaScript, so this catches it.)
  if (rounded === 0) rounded = 0;

  const sign = rounded < 0 ? "-" : "";
  return `${sign}${prefix}${Math.abs(rounded).toFixed(decimals)}`;
}
