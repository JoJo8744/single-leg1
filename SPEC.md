# Options Calculator Spec

Single-leg options calculator: Black-Scholes price, Greeks and payoff at expiry.
Conventions match tastytrade so results can be checked against the broker.

## Inputs
For each: meaning, unit/format, allowed range, default.

- **Spot price:** current price of the underlying, dollars per share (e.g. 156.13). Must be > 0 and at most 1,000,000. Default: 100.
- **Strike:** strike price, dollars per share. Must be > 0 and at most 1,000,000. Default: 100.
- **Premium:** price paid (long) or received (short) for the option, dollars per share (e.g. 5.85). Must be > 0. Default: the calculated theoretical price; the user can override it with what they actually paid. Only used for P&L / payoff.
- **Implied volatility:** typed as a percentage (30 = 30%), converted to a decimal (0.30) for the math. Allowed: 1 to 500. Default: 30.
- **Days to expiry:** calendar days, decimals allowed (e.g. 3.27 = 3 days and about 6.5 hours until the 4:00 p.m. ET close on expiry day). Must be ≥ 0. Default: 30. Fractions matter for short-dated options: with whole days, a 3-day option was noticeably mispriced. At 0 days, T = 0 breaks Black-Scholes (division by zero), so (decided in step 11): price = intrinsic value (call max(S − K, 0), put max(K − S, 0)); delta = +1 / −1 if in the money, 0 if out of the money, "—" if spot = strike exactly; gamma, theta, vega and rho show "—". Cards show an "At expiry" note.
- **Risk-free rate:** typed as a percentage (4.5 = 4.5%), converted to a decimal (0.045) for the math. Allowed: 0 to 20. Default: 4.
- **Call / Put:** toggle. Default: Call.
- **Long / Short:** toggle, independent of Call/Put (long = bought, short = sold). Default: Long.
- **Quantity:** number of contracts, whole number from 1 to 10,000. Multiplier: 100 shares per contract. Default: 1.

## Outputs
Math functions always work **per share** and always return the **long** value.
The UI converts to position values: × 100 × quantity × (+1 long / −1 short).

- **Theoretical price:** per share (like a broker quote, e.g. 5.85). Also show position value = price × 100 × quantity.
- **Delta:** change in option price per $1 move in spot. Per share; displayed per position.
- **Gamma:** change in delta per $1 move in spot. Per share; displayed per position.
- **Theta:** change in option price per calendar day (annual theta / 365). Per share; displayed per position.
- **Vega:** change in option price per 1 vol point (1% IV). Per share; displayed per position.
- **Rho:** change in option price per 1 percentage point change in rate. Per share; displayed per position.
- **Payoff at expiry:** P&L per position including premium, across a range of spot prices (chart).
- **Breakeven:** spot price at expiry where P&L = 0.
- **Max profit / max loss:** per position. Can be unlimited (long call profit, short call loss); show "Unlimited" instead of a number.

## Conventions
- **Time:** T = days / 365.
- **Percentages:** users type percentages; inputs are divided by 100 before the math.
- **Precision:** do all math at full precision; round only for display (price 2 decimals, Greeks 2–4 decimals). Money: thousands separators ($9,500.00); from 1,000,000 compact ($1M, $1.25M, $3.4B).
- **Short positions:** all position Greeks flip sign (delta, gamma, theta, vega, rho). The option's price does not flip; P&L and position value do.
- **Payoff chart x-axis:** spot ± 20% (possibly user-adjustable later).
- **Invalid input:** never show NaN. Show a message instead (same approach as the converter).

## Out of scope for v1
- American-style exercise (early exercise)
- Dividends
- Live market data
- Multi-leg strategies
- Solving for IV from a market price

## Test cases (for step 6)
Source: tastytrade, 1 Dec 2026 ~15:28 CET. NVDA, long 1 contract.
Spot = stock bid/ask midpoint. IV = that strike's own IV.
Delta and theta are per contract (×100), from the bottom bar.
Gamma and vega are per share, rounded to 2 decimals by tastytrade (rough check only).
Risk-free rate: not shown by tastytrade; start with 4% and see how close it gets.

| # | Option        | DTE | Spot    | IV     | Mid   | Delta  | Theta   | Gamma | Vega |
|---|---------------|-----|---------|--------|-------|--------|---------|-------|------|
| 1 | Dec 4 160 C   | 3   | 155.92  | 86.41% | 3.375 | 41.50  | -76.424 | 0.03  | 0.06 |
| 2 | Dec 31 160 C  | 30  | 156.135 | 55.50% | 8.25  | 47.75  | -16.452 | 0.02  | 0.18 |
| 3 | Dec 31 145 P  | 30  | 156.05  | 56.69% | 5.25  | -28.88 | -14.430 | 0.01  | 0.15 |
| 4 | Dec 31 185 C  | 30  | 156.285 | 54.30% | 1.865 | 15.55  | -9.614  | 0.01  | 0.11 |

Expected: delta within ~1, price within a few cents, theta within ~5–10%.
Put prices may differ slightly (tastytrade likely uses an American-style model).

Extra checks (no broker needed):
- Put-call parity: C − P = S − K·e^(−rT) for the same strike and expiry.
- Deep ITM call: delta close to 1. Deep OTM call: delta close to 0.
- Long call and long put with the same inputs have the same gamma and vega.