// All input validation, in one pure function (no React).
// Takes the raw strings the user typed, returns either the parsed numbers or one error per field.
// Ranges come from SPEC.md.

export type RawInputs = {
  spot: string;
  strike: string;
  iv: string; // percent, e.g. "30"
  days: string;
  rate: string; // percent, e.g. "4"
  quantity: string;
  premium: string; // empty = use the theoretical price
};

// Numbers in the same units the user typed (IV 30, rate 4, days 30). See toMathUnits below.
export type ValidInputs = {
  spot: number;
  strike: number;
  iv: number;
  days: number;
  rate: number;
  quantity: number;
  premium: number | null; // null = not entered
};

export type ValidationResult =
  | { ok: true; values: ValidInputs; warnings: { premium?: string } }
  | { ok: false; errors: Partial<Record<keyof RawInputs, string>> };

const NOT_A_NUMBER = "Enter a number, e.g. 3.5 or 3,5";

// Strict text -> number. Returns null if the text isn't a plain, finite number.
export function parseNumber(text: string): number | null {
  const t = text.trim();

  // Comma = decimal separator. Reject anything ambiguous: "1,2,3" or "1,250.50".
  const commaCount = t.split(",").length - 1;
  if (commaCount > 1 || (commaCount === 1 && t.includes("."))) return null;
  const normalized = t.replace(",", ".");

  // Only digits, dot, e/E (like 1e3), + and -. Blocks e.g. "0x10", which Number() reads as 16.
  if (!/^[0-9.eE+-]+$/.test(normalized)) return null;

  // Number(), not parseFloat: Number("3abc") is NaN, parseFloat("3abc") would be 3.
  const n = Number(normalized);
  // "1e400" is Infinity: not finite, so invalid.
  return Number.isFinite(n) ? n : null;
}

// One field: either a value or an error message.
type Field = { value: number; error?: undefined } | { value?: undefined; error: string };

function readRequired(text: string, inRange: (n: number) => boolean, rangeMessage: string): Field {
  if (text.trim() === "") return { error: "Required" };
  const n = parseNumber(text);
  if (n === null) return { error: NOT_A_NUMBER };
  if (!inRange(n)) return { error: rangeMessage };
  return { value: n };
}

export function validateInputs(raw: RawInputs, type: "call" | "put"): ValidationResult {
  // 1_000_000 is just 1000000; the underscores only make it easier to read.
  const spot = readRequired(raw.spot, (n) => n > 0 && n <= 1_000_000, "Spot must be between 0 and 1,000,000");
  const strike = readRequired(raw.strike, (n) => n > 0 && n <= 1_000_000, "Strike must be between 0 and 1,000,000");
  const iv = readRequired(raw.iv, (n) => n >= 1 && n <= 500, "IV must be between 1 and 500");
  const days = readRequired(raw.days, (n) => n >= 0, "Days must be 0 or more");
  const rate = readRequired(raw.rate, (n) => n >= 0 && n <= 20, "Rate must be between 0 and 20");
  const quantity = readRequired(
    raw.quantity,
    (n) => Number.isInteger(n) && n >= 1 && n <= 10_000,
    "Quantity must be a whole number from 1 to 10,000",
  );
  // Premium is optional: empty is fine.
  const premium: Field | { value: null; error?: undefined } =
    raw.premium.trim() === ""
      ? { value: null }
      : readRequired(raw.premium, (n) => n > 0, "Premium must be greater than 0 (or leave it empty)");

  const errors: Partial<Record<keyof RawInputs, string>> = {};
  if (spot.error) errors.spot = spot.error;
  if (strike.error) errors.strike = strike.error;
  if (iv.error) errors.iv = iv.error;
  if (days.error) errors.days = days.error;
  if (rate.error) errors.rate = rate.error;
  if (quantity.error) errors.quantity = quantity.error;
  if (premium.error) errors.premium = premium.error;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  // No errors, so every value is set. The ! tells TypeScript "this isn't undefined here".
  const values: ValidInputs = {
    spot: spot.value!,
    strike: strike.value!,
    iv: iv.value!,
    days: days.value!,
    rate: rate.value!,
    quantity: quantity.value!,
    premium: premium.value!,
  };

  // Warnings: suspicious but allowed.
  const warnings: { premium?: string } = {};
  if (values.premium !== null) {
    if (type === "call" && values.premium >= values.spot) {
      warnings.premium = "Premium is at or above the spot price. A call is never worth more than the stock.";
    }
    if (type === "put" && values.premium >= values.strike) {
      warnings.premium = "Premium is at or above the strike. A put is never worth more than the strike.";
    }
  }

  return { ok: true, values, warnings };
}

// Typed units -> math units. The only place % is divided by 100 and days become years.
export function toMathUnits(v: ValidInputs) {
  return {
    S: v.spot,
    K: v.strike,
    T: v.days / 365,
    r: v.rate / 100,
    sigma: v.iv / 100,
  };
}
