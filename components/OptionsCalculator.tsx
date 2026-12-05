"use client";

import { useState } from "react";
import { optionPrice, delta, gamma, theta, vega, rho } from "@/lib/blackScholes";
import { payoffData, breakevenAtExpiry, toPosition, maxProfitLoss } from "@/lib/payoff";
import ResultCard from "@/components/ResultCard";
import PayoffChart from "@/components/PayoffChart";
import SegmentedToggle from "@/components/SegmentedToggle";

// Input form (step 7), result cards (step 8), payoff chart (step 9),
// Call/Put, Long/Short and quantity (step 10).
// Still to come: validation in step 11, premium input later.

export default function OptionsCalculator() {
  // Each typed input keeps what the user typed as a STRING (controlled inputs, see SPEC).
  // Defaults come from SPEC.md.
  const [spot, setSpot] = useState("100");
  const [strike, setStrike] = useState("100");
  const [ivPercent, setIvPercent] = useState("30"); // typed as %, e.g. 30 = 30%
  const [days, setDays] = useState("30"); // calendar days, decimals allowed
  const [ratePercent, setRatePercent] = useState("4"); // typed as %, e.g. 4 = 4%
  const [quantity, setQuantity] = useState("1"); // number of contracts

  // The toggles can only ever hold one of two values, so they're not strings to convert.
  const [type, setType] = useState<"call" | "put">("call");
  const [side, setSide] = useState<"long" | "short">("long");

  // Convert the strings into the "math units" that lib/blackScholes.ts expects.
  // This is the only place where percentages are divided by 100 and days become years.
  const S = Number(spot);
  const K = Number(strike);
  const sigma = Number(ivPercent) / 100;
  const T = Number(days) / 365;
  const r = Number(ratePercent) / 100;

  // Position inputs.
  const q = Number(quantity);
  const quantityValid = Number.isInteger(q) && q >= 1; // whole number, 1 or more
  const direction: 1 | -1 = side === "long" ? 1 : -1;

  // Per-share values for a LONG option, straight from the math engine (never flipped here).
  // Note the argument order: S, K, T, r, sigma (T before r, sigma last).
  const price = optionPrice(S, K, T, r, sigma, type);
  const deltaValue = delta(S, K, T, r, sigma, type);
  const gammaValue = gamma(S, K, T, r, sigma);
  const thetaValue = theta(S, K, T, r, sigma, type);
  const vegaValue = vega(S, K, T, r, sigma);
  const rhoValue = rho(S, K, T, r, sigma, type);

  // Per share -> per position for this position, via toPosition (the only place × 100 happens).
  // With an invalid quantity there is no position, so the result is NaN and shows as "—".
  function position(perShare: number): number {
    return quantityValid ? toPosition(perShare, q, direction) : NaN;
  }

  // Payoff chart and max profit/loss. Premium = theoretical price until there's a premium input.
  const premium = price;
  const chartData = quantityValid
    ? payoffData({ S, K, T, r, sigma, type, premium, direction, quantity: q })
    : [];
  const breakeven = breakevenAtExpiry(K, premium, type);
  const { maxProfit, maxLoss } = quantityValid
    ? maxProfitLoss(K, premium, type, direction, q)
    : { maxProfit: NaN, maxLoss: NaN };

  // e.g. "long 1 call", "short 2 puts". Without a valid quantity: "long call".
  const positionText = quantityValid
    ? `${side} ${q} ${type}${q === 1 ? "" : "s"}`
    : `${side} ${type}`;

  return (
    <main className="mx-auto w-full max-w-xl p-8">
      <h1 className="mb-6 text-2xl font-bold">Options Calculator</h1>

      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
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
        <NumberInput label="Spot price ($)" value={spot} onChange={setSpot} />
        <NumberInput label="Strike ($)" value={strike} onChange={setStrike} />
        <NumberInput label="Implied volatility (%)" value={ivPercent} onChange={setIvPercent} />
        <NumberInput label="Days to expiry" value={days} onChange={setDays} />
        <NumberInput label="Risk-free rate (%)" value={ratePercent} onChange={setRatePercent} />
        <div>
          <NumberInput label="Quantity (contracts)" value={quantity} onChange={setQuantity} step="1" />
          {!quantityValid && (
            <p className="mt-1 text-sm text-red-600">Quantity must be a whole number of 1 or more.</p>
          )}
        </div>
      </form>

      {/* Result cards: 2 columns on mobile, 3 from the sm breakpoint up.
          Price: per share (never flips). Greeks: per position (flip for short), per share underneath. */}
      <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <ResultCard
          label={`Theoretical price (${type}, per share)`}
          value={formatNumber(price, 2)}
          hint={`Position value: ${formatMoney(position(price))}`}
        />
        <ResultCard
          label="Delta"
          value={formatNumber(position(deltaValue), 2)}
          hint={`per share ${formatNumber(deltaValue, 4)} · per $1 move`}
        />
        <ResultCard
          label="Gamma"
          value={formatNumber(position(gammaValue), 2)}
          hint={`per share ${formatNumber(gammaValue, 4)} · delta change per $1`}
        />
        <ResultCard
          label="Theta"
          value={formatNumber(position(thetaValue), 2)}
          hint={`per share ${formatNumber(thetaValue, 4)} · per day`}
        />
        <ResultCard
          label="Vega"
          value={formatNumber(position(vegaValue), 2)}
          hint={`per share ${formatNumber(vegaValue, 4)} · per 1% vol`}
        />
        <ResultCard
          label="Rho"
          value={formatNumber(position(rhoValue), 2)}
          hint={`per share ${formatNumber(rhoValue, 4)} · per 1% rate`}
        />
      </section>

      {/* Payoff chart: P&L per position, at expiry and today. */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Payoff ({positionText}, per position)</h2>
        <PayoffChart data={chartData} spot={S} breakeven={breakeven} />
        <div className="mt-2 text-sm">
          <p>Breakeven at expiry: {formatMoney(breakeven)}</p>
          <p>Max profit: {formatMoney(maxProfit)}</p>
          <p>Max loss: {formatMoney(maxLoss)}</p>
        </div>
      </section>
    </main>
  );
}

// One labelled input box. Reused for every typed input above so the markup isn't repeated.
function NumberInput({
  label,
  value,
  onChange,
  step = "any", // default: allow decimals like 3.27 days or 55.5% IV
}: {
  label: string;
  value: string;
  onChange: (newValue: string) => void;
  step?: string; // "1" for whole numbers (quantity)
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <input
        type="number"
        step={step}
        inputMode={step === "1" ? "numeric" : "decimal"} // phone keypad with or without a decimal point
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

// Dollar amounts: "$359.11", "-$359.11", "Unlimited" for Infinity, "—" for NaN.
function formatMoney(x: number): string {
  if (x === Infinity) return "Unlimited";
  if (!Number.isFinite(x)) return "—";
  return x < 0 ? `-$${(-x).toFixed(2)}` : `$${x.toFixed(2)}`;
}
