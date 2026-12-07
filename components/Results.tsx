// Result cards, payoff chart and max profit/loss.
// Only ever rendered with VALID inputs (OptionsCalculator checks first), so no validation here.

import { quote } from "@/lib/pricing";
import { payoffData, breakevenAtExpiry, toPosition, maxProfitLoss } from "@/lib/payoff";
import { toMathUnits, type ValidInputs } from "@/lib/validate";
import { formatNumber } from "@/lib/format";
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
  const { maxProfit, maxLoss } = maxProfitLoss(K, premium, type, direction, q);

  // e.g. "long 1 call", "short 2 puts"
  const positionText = `${side} ${q} ${type}${q === 1 ? "" : "s"}`;
  const note = atExpiry ? "At expiry" : undefined;

  return (
    <>
      {/* Result cards: 2 columns on mobile, 3 from the sm breakpoint up.
          Price: per share (never flips). Greeks: per position (flip for short), per share underneath. */}
      <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <ResultCard
          label={`Theoretical price (${type}, per share)`}
          value={formatNumber(price, 2)}
          hint={`Position value: ${formatNumber(position(price), 2, "$")}`}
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

      {/* Payoff chart: P&L per position, at expiry and today. */}
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Payoff ({positionText}, per position)</h2>
        <PayoffChart data={chartData} spot={S} breakeven={breakeven} />
        <div className="mt-2 text-sm">
          <p>
            Premium used: {formatNumber(premium, 2, "$")} per share ({premiumSource})
          </p>
          <p>Breakeven at expiry: {formatNumber(breakeven, 2, "$")}</p>
          <p>Max profit: {maxProfit === Infinity ? "Unlimited" : formatNumber(maxProfit, 2, "$")}</p>
          <p>Max loss: {maxLoss === Infinity ? "Unlimited" : formatNumber(maxLoss, 2, "$")}</p>
        </div>
      </section>
    </>
  );
}
