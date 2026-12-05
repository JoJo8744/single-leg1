"use client";

import { useState } from "react";
import { optionPrice, delta, gamma, theta, vega, rho } from "@/lib/blackScholes";
import { payoffData, breakevenAtExpiry } from "@/lib/payoff";
import ResultCard from "@/components/ResultCard";
import PayoffChart from "@/components/PayoffChart";

// Input form (step 7), result cards (step 8) and payoff chart (step 9).
// Still to come: premium input, Call/Put, Long/Short and quantity in step 10, validation in step 11.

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

  // Results, recalculated on every render (every keystroke). No extra state needed.
  // Per share, long, always a call for now: Call/Put and position values come in step 10.
  // Note the argument order: S, K, T, r, sigma (T before r, sigma last).
  const price = optionPrice(S, K, T, r, sigma, "call");
  const deltaValue = delta(S, K, T, r, sigma, "call");
  const gammaValue = gamma(S, K, T, r, sigma);
  const thetaValue = theta(S, K, T, r, sigma, "call");
  const vegaValue = vega(S, K, T, r, sigma);
  const rhoValue = rho(S, K, T, r, sigma, "call");

  // Payoff chart data. Temporary: premium = theoretical price, long 1 contract, call.
  // Step 10 replaces the fixed "call", 1 and 1 with the toggles and quantity input.
  const premium = price;
  const chartData = payoffData({ S, K, T, r, sigma, type: "call", premium, direction: 1, quantity: 1 });
  const breakeven = breakevenAtExpiry(K, premium, "call");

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

      {/* Result cards: 2 columns on mobile, 3 from the sm breakpoint up. */}
      <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <ResultCard label="Theoretical price (call)" value={formatNumber(price, 2)} hint="per share" />
        <ResultCard label="Delta" value={formatNumber(deltaValue, 4)} hint="per $1 move in spot, per share" />
        <ResultCard label="Gamma" value={formatNumber(gammaValue, 4)} hint="change in delta per $1 move, per share" />
        <ResultCard label="Theta" value={formatNumber(thetaValue, 4)} hint="per day, per share" />
        <ResultCard label="Vega" value={formatNumber(vegaValue, 4)} hint="per 1% vol move, per share" />
        <ResultCard label="Rho" value={formatNumber(rhoValue, 4)} hint="per 1% rate move, per share" />
      </section>

      {/* Payoff chart: P&L per position, at expiry and today. */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Payoff (long 1 call, per position)</h2>
        <PayoffChart data={chartData} spot={S} breakeven={breakeven} />
        <p className="mt-2 text-sm">Breakeven at expiry: ${formatNumber(breakeven, 2)}</p>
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

// Round for display only (the math stays at full precision).
// Never show NaN or Infinity (SPEC rule): show "—" instead. Full validation comes in step 11.
function formatNumber(x: number, decimals: number): string {
  return Number.isFinite(x) ? x.toFixed(decimals) : "—";
}
