"use client";

import { useState } from "react";
import { validateInputs, toMathUnits } from "@/lib/validate";
import { optionValue } from "@/lib/pricing";
import { formatNumber } from "@/lib/format";
import SegmentedToggle from "@/components/SegmentedToggle";
import Results from "@/components/Results";

// The input form. It holds the state and asks lib/validate.ts whether the inputs are OK.
// Valid -> <Results /> does the math and shows it. Invalid -> a message, never old results.

export default function OptionsCalculator() {
  // Each typed input keeps what the user typed as a STRING (controlled inputs, see SPEC).
  // Defaults come from SPEC.md.
  const [spot, setSpot] = useState("100");
  const [strike, setStrike] = useState("100");
  const [ivPercent, setIvPercent] = useState("30"); // typed as %, e.g. 30 = 30%
  const [days, setDays] = useState("30"); // calendar days, decimals allowed
  const [ratePercent, setRatePercent] = useState("4"); // typed as %, e.g. 4 = 4%
  const [quantity, setQuantity] = useState("1"); // number of contracts
  const [premium, setPremium] = useState(""); // per share; empty = use the theoretical price

  // The toggles can only ever hold one of two values, so they're not strings to convert.
  const [type, setType] = useState<"call" | "put">("call");
  const [side, setSide] = useState<"long" | "short">("long");

  // All validation happens in lib/validate.ts. Recalculated on every render, like everything else.
  const result = validateInputs(
    { spot, strike, iv: ivPercent, days, rate: ratePercent, quantity, premium },
    type,
  );
  const errors = result.ok ? {} : result.errors;

  // Premium placeholder: the theoretical price, when the inputs are valid.
  let premiumPlaceholder = "theoretical price";
  if (result.ok) {
    const { S, K, T, r, sigma } = toMathUnits(result.values);
    premiumPlaceholder = `${formatNumber(optionValue(S, K, T, r, sigma, type), 2)} (theoretical)`;
  }

  return (
    // tabular-nums: every digit gets the same width, so numbers line up. Inherited by everything inside.
    <main className="mx-auto w-full max-w-6xl px-4 py-6 text-neutral-100 tabular-nums md:px-8 md:py-10">
      <h1 className="mb-6 text-2xl font-bold">Options Calculator</h1>

      {/* Phone: one column (inputs, then results). md and up: inputs left (20rem), results right.
          minmax(0, 1fr) lets the right column shrink instead of making the page scroll sideways. */}
      <div className="grid gap-6 md:grid-cols-[20rem_minmax(0,1fr)] md:gap-8">
        <form
          className="grid grid-cols-2 gap-x-3 gap-y-4 self-start rounded-xl border border-neutral-800 bg-neutral-900 p-4 md:sticky md:top-6"
          onSubmit={(e) => e.preventDefault()}
        >
          <SegmentedToggle
            label="Option type"
            options={[
              { value: "call", label: "Call" },
              { value: "put", label: "Put" },
            ]}
            value={type}
            onChange={setType}
          />
          <SegmentedToggle
            label="Side"
            options={[
              { value: "long", label: "Long" },
              { value: "short", label: "Short" },
            ]}
            value={side}
            onChange={setSide}
          />
          <NumberInput label="Spot price ($)" value={spot} onChange={setSpot} error={errors.spot} />
          <NumberInput label="Strike ($)" value={strike} onChange={setStrike} error={errors.strike} />
          <NumberInput label="Implied volatility (%)" value={ivPercent} onChange={setIvPercent} error={errors.iv} />
          <NumberInput label="Days to expiry" value={days} onChange={setDays} error={errors.days} />
          <NumberInput label="Risk-free rate (%)" value={ratePercent} onChange={setRatePercent} error={errors.rate} />
          <NumberInput
            label="Quantity (contracts)"
            value={quantity}
            onChange={setQuantity}
            error={errors.quantity}
            wholeNumber
          />
          <NumberInput
            label="Premium ($ per share, optional)"
            value={premium}
            onChange={setPremium}
            error={errors.premium}
            warning={result.ok ? result.warnings.premium : undefined}
            placeholder={premiumPlaceholder}
            wide
          />
        </form>

        <div className="min-w-0">
          {result.ok ? (
            <Results values={result.values} type={type} side={side} />
          ) : (
            <p className="rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-red-300">
              Fix the highlighted inputs.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

// One labelled input box with an optional error (red) or warning (amber) under it.
// type="text", not "number": number boxes throw away "3,5", and lib/validate.ts accepts it.
function NumberInput({
  label,
  value,
  onChange,
  error,
  warning,
  placeholder,
  wholeNumber = false,
  wide = false,
}: {
  label: string;
  value: string;
  onChange: (newValue: string) => void;
  error?: string;
  warning?: string;
  placeholder?: string;
  wholeNumber?: boolean; // quantity: phone keypad without a decimal point
  wide?: boolean; // spans both columns of the input grid (premium)
}) {
  return (
    <label className={"flex min-w-0 flex-col gap-1.5 " + (wide ? "col-span-2" : "")}>
      <span className="text-sm font-medium text-neutral-300">{label}</span>
      <input
        type="text"
        inputMode={wholeNumber ? "numeric" : "decimal"} // number keypad on phones
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={
          // min-h-11 = 44px tap target. text-base (16px) stops iPhones zooming in when you tap the box.
          // text-neutral-100: set explicitly, so the typed value never falls back to the browser's black.
          "min-h-11 w-full min-w-0 rounded-lg border bg-neutral-950 px-3 text-base text-neutral-100 tabular-nums " +
          "placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-sky-500 " +
          (error ? "border-red-500" : "border-neutral-700")
        }
      />
      {error && <span className="text-sm text-red-400">{error}</span>}
      {!error && warning && <span className="text-sm text-amber-400">{warning}</span>}
    </label>
  );
}
