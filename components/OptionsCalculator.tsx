"use client";

import { useState } from "react";
import { optionPrice } from "@/lib/blackScholes";

// Step 7: the input form, wired to state.
// Results (price + Greeks) come in step 8, the payoff chart and premium in step 9,
// Call/Put, Long/Short and quantity in step 10, validation in step 11.

export default function OptionsCalculator() {
  // Each input keeps what the user typed as a STRING (controlled inputs, see SPEC).
  // Defaults come from SPEC.md.
  const [spot, setSpot] = useState("100");
  const [strike, setStrike] = useState("100");
  const [ivPercent, setIvPercent] = useState("30"); // typed as %, e.g. 30 = 30%
  const [days, setDays] = useState("30"); // calendar days, decimals allowed
  const [ratePercent, setRatePercent] = useState("4"); // typed as %, e.g. 4 = 4%

  // Convert the strings into the "math units" that lib/blackScholes.ts expects.
  // This is the only place where percentages are divided by 100 and days become years.
  const S = Number(spot);
  const K = Number(strike);
  const sigma = Number(ivPercent) / 100;
  const T = Number(days) / 365;
  const r = Number(ratePercent) / 100;

  // Temporary wiring check. Always a call for now: the Call/Put toggle comes in step 10.
  // Note the argument order: S, K, T, r, sigma (T before r, sigma last).
  const price = optionPrice(S, K, T, r, sigma, "call");

  return (
    <main className="mx-auto w-full max-w-xl p-8">
      <h1 className="mb-6 text-2xl font-bold">Options Calculator</h1>

      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <NumberInput label="Spot price ($)" value={spot} onChange={setSpot} />
        <NumberInput label="Strike ($)" value={strike} onChange={setStrike} />
        <NumberInput label="Implied volatility (%)" value={ivPercent} onChange={setIvPercent} />
        <NumberInput label="Days to expiry" value={days} onChange={setDays} />
        <NumberInput label="Risk-free rate (%)" value={ratePercent} onChange={setRatePercent} />
      </form>

      {/* Temporary: step 8 replaces this with proper result cards. */}
      <p className="mt-6 font-mono">Theoretical call price (per share): {show(price)}</p>

      {/* Temporary check panel: shows exactly what the math functions will receive.
          Step 8 replaces this with the real result cards. */}
      <section className="mt-8 rounded border border-gray-300 p-4 font-mono text-sm">
        <h2 className="mb-2 font-sans font-semibold">Values sent to the math (temporary)</h2>
        <p>S = {show(S)}</p>
        <p>K = {show(K)}</p>
        <p>sigma = {show(sigma)}</p>
        <p>T = {show(T)} years</p>
        <p>r = {show(r)}</p>
      </section>
    </main>
  );
}

// One labelled input box. Reused five times above so the markup isn't repeated.
function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (newValue: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <input
        type="number"
        step="any" // allow decimals like 3.27 days or 55.5% IV
        inputMode="decimal" // decimal keypad on phones
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-gray-300 px-3 py-2"
      />
    </label>
  );
}

// Never show NaN (SPEC rule). Full validation comes in step 11.
function show(x: number): string {
  return Number.isFinite(x) ? String(x) : "invalid input";
}
