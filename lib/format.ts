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

// Money: same rules as formatNumber, plus thousands separators and a compact form for big amounts.
// formatMoney(9500)          -> "$9,500.00"
// formatMoney(-9500)         -> "-$9,500.00"
// formatMoney(1_000_000)     -> "$1M"      (compact from 1,000,000, inclusive)
// formatMoney(1_250_000)     -> "$1.25M"
// formatMoney(3_400_000_000) -> "$3.4B"
// formatMoney(1234.56, 0)    -> "$1,235"   (0 decimals: chart axis ticks)
export function formatMoney(x: number | null, decimals = 2): string {
  if (x === null || !Number.isFinite(x)) return "—";

  // Same as formatNumber: round first, then turn -0 into 0.
  let rounded = Number(x.toFixed(decimals));
  if (rounded === 0) rounded = 0;

  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);

  if (abs >= 1_000_000) return `${sign}$${compact(abs)}`;

  // "en-US" on purpose: without it a Slovenian browser would print "9.500,00".
  const text = abs.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}$${text}`;
}

// 1_250_000 -> "1.25M", 3_400_000_000 -> "3.4B". Up to 2 decimals, trailing zeros dropped.
function compact(abs: number): string {
  const units = [
    { size: 1e12, suffix: "T" },
    { size: 1e9, suffix: "B" },
    { size: 1e6, suffix: "M" },
  ];
  // units is ordered biggest first, so i = 0 is T.
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    if (abs < unit.size) continue;
    // Number(...) drops trailing zeros: Number("3.40") is 3.4.
    const value = Number((abs / unit.size).toFixed(2));
    // 999,999,999 would show as "1000M": step up to the next unit ("1B") instead.
    if (value >= 1000 && i > 0) return `${Number((abs / units[i - 1].size).toFixed(2))}${units[i - 1].suffix}`;
    return `${value}${unit.suffix}`;
  }
  return String(abs); // not reached: compact is only called from 1,000,000 up
}
