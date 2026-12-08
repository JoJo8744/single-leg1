// Result cards, payoff chart and max profit/loss.
// Only ever rendered with VALID inputs (OptionsCalculator checks first), so no validation here.

import { quote } from "@/lib/pricing";
import { payoffData, breakevenAtExpiry, toPosition, maxProfitLoss, chartRange } from "@/lib/payoff";
import { toMathUnits, type ValidInputs } from "@/lib/validate";
import { formatNumber, formatMoney } from "@/lib/format";
import ResultCard from "@/components/ResultCard";
import PayoffChart from "@/components/PayoffChart";

export default function Results({
  values,
  type,
  side,
}: {
  values: ValidInputs;
  type: "call" | "put";
  side: "long" | "short";
}) {
  // Typed units -> math units (% / 100, days / 365) in one place: lib/validate.ts.
  const { S, K, T, r, sigma } = toMathUnits(values);
  const q = values.quantity;
  const direction: 1 | -1 = side === "long" ? 1 : -1;
  const atExpiry = values.days === 0;

  // Per share, LONG, from the pricing wrapper (Black-Scholes, or expiry rules at days = 0).
  const { price, delta, gamma, theta, vega, rho } = quote(S, K, T, r, sigma, type);

  // Per share -> per position via toPosition. A Greek that isn't defined (null) stays null.
  function position(perShare: number | null): number | null {
    return perShare === null ? null : toPosition(perShare, q, direction);
  }

  // Premium: what the user typed, or the theoretical price if empty.
  // Used for P&L only. The price card and the Greeks always use the theoretical price.
  const premium = values.premium ?? price;
  const premiumSource = values.premium === null ? "theoretical price" : "your premium";

  const chartData = payoffData({ S, K, T, r, sigma, type, premium, direction, quantity: q });
  const breakeven = breakevenAtExpiry(K, premium, type);
  const range = chartRange(S, K, breakeven); // same range payoffData used: low, high and the tick step
  const { maxProfit, maxLoss } = maxProfitLoss(K, premium, type, direction, q);

  // e.g. "long 1 call", "short 2 puts"
  const positionText = `${side} ${q} ${type}${q === 1 ? "" : "s"}`;
  const note = atExpiry ? "At expiry" : undefined;

  return (
    // Order (also the reading order on a phone): cards, P&L summary, chart.
    <div className="flex flex-col gap-6">
      {/* Result cards: 2 columns, 3 from lg up (at md the right column is still narrow).
          Price: per share (never flips). Greeks: per position (flip for short), per share underneath.
          Greeks stay neutral in color: green/red is only for money results. */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <ResultCard
          label={`Theoretical price (${type}, per share)`}
          value={formatMoney(price)}
          hint={`Position value: ${formatMoney(position(price))}`}
          note={note}
        />
        <ResultCard
          label="Delta"
          value={formatNumber(position(delta), 2)}
          hint={`per share ${formatNumber(delta, 4)} · per $1 move`}
          note={note}
        />
        <ResultCard
          label="Gamma"
          value={formatNumber(position(gamma), 2)}
          hint={`per share ${formatNumber(gamma, 4)} · delta change per $1`}
          note={note}
        />
        <ResultCard
          label="Theta"
          value={formatNumber(position(theta), 2)}
          hint={`per share ${formatNumber(theta, 4)} · per day`}
          note={note}
        />
        <ResultCard
          label="Vega"
          value={formatNumber(position(vega), 2)}
          hint={`per share ${formatNumber(vega, 4)} · per 1% vol`}
          note={note}
        />
        <ResultCard
          label="Rho"
          value={formatNumber(position(rho), 2)}
          hint={`per share ${formatNumber(rho, 4)} · per 1% rate`}
          note={note}
        />
      </section>

      {/* P&L summary: one row per value (label left, value right), so it fits at any width.
          Green/red only for money results: max profit and max loss, and only when not zero
          ($0 stays neutral). "Unlimited" (Infinity) counts as > 0, so it keeps its color. */}
      <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="mb-2 font-semibold text-neutral-100">P&amp;L at expiry ({positionText})</h2>
        <dl className="divide-y divide-neutral-800 text-sm">
          <SummaryRow
            label={`Premium used (${premiumSource})`}
            value={`${formatMoney(premium)} / share`}
          />
          <SummaryRow label="Breakeven" value={formatMoney(breakeven)} />
          <SummaryRow
            label="Max profit"
            value={maxProfit === Infinity ? "Unlimited" : formatMoney(maxProfit)}
            valueClass={maxProfit > 0 ? "text-emerald-400" : undefined}
          />
          <SummaryRow
            label="Max loss"
            value={maxLoss === Infinity ? "Unlimited" : formatMoney(maxLoss)}
            valueClass={maxLoss > 0 ? "text-red-400" : undefined}
          />
        </dl>
      </section>

      {/* Payoff chart: P&L per position, at expiry and today. */}
      <section className="min-w-0 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="mb-3 font-semibold text-neutral-100">Payoff ({positionText}, per position)</h2>
        <PayoffChart data={chartData} spot={S} breakeven={breakeven} range={range} />
      </section>
    </div>
  );
}

// One line of the P&L summary. min-w-0 + truncate: a very long value is cut with "…", never overflows.
function SummaryRow({ label, value, valueClass = "text-neutral-100" }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-neutral-400">{label}</dt>
      <dd className={"min-w-0 truncate text-base font-semibold " + valueClass} title={value}>
        {value}
      </dd>
    </div>
  );
}
