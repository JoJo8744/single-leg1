# Single-Leg Options Calculator

A calculator for one option at a time. It shows the Black-Scholes price, the Greeks (delta, gamma, theta, vega, rho) and a payoff chart.

**Live:** [LIVE_URL]

## Features
- **Inputs:** spot, strike, implied volatility (%), days to expiry, risk-free rate (%), quantity, optional premium paid, Call/Put, Long/Short.
- **Outputs:** theoretical price per share and position value; delta, gamma, theta, vega and rho per position (per share underneath); breakeven, max profit and max loss ("Unlimited" where it applies).
- **Payoff chart:** P&L at expiry and today across a range of spot prices, with green where you make money and red where you lose it.
- Each invalid input shows its own message. Nothing shows `NaN`.
- Works on a phone.

## Assumptions and conventions
- European-style options, no dividends.
- T = calendar days / 365. Fractional days are allowed (3.27).
- Theta is per calendar day, vega per 1 vol point, rho per 1 percentage point of rate.
- Position values = per share × 100 × quantity. Signs flip for short positions (the option's price itself doesn't).
- At 0 days the price is the intrinsic value. Delta is ±1 or 0, and the other Greeks show "—".
- Conventions match tastytrade, so results can be checked against the broker.

## Not included (yet)
American exercise, dividends, live market data, multi-leg strategies, solving for IV from a market price.

## Run locally
```bash
npm install      # install dependencies
npm run dev      # dev server at http://localhost:3000
npm test         # run the unit tests
npm run build    # production build
```

## Project structure
```
lib/
  blackScholes.ts   Black-Scholes math: normal distribution, d1/d2, price and the five Greeks
  pricing.ts        Price and Greeks for the app: Black-Scholes before expiry, intrinsic value at 0 days
  validate.ts       Input checks and parsing (comma or dot as decimal), conversion of % and days to math units
  payoff.ts         Per share -> per position, chart data and range, breakeven, max profit/loss
  format.ts         Number and money display ("—" for missing values, $9,500.00, $1.25M)
components/
  OptionsCalculator.tsx   Input form and state; shows results only when the inputs are valid
  Results.tsx             Result cards, P&L summary and the chart
  PayoffChart.tsx         Payoff chart (Recharts)
  ResultCard.tsx          One result card
  SegmentedToggle.tsx     Two-button switch (Call/Put, Long/Short)
SPEC.md                   Every input, output, unit and convention
```

## Testing
Unit tests (Vitest) sit next to each file in `lib/`. They cover the Black-Scholes math, pricing at expiry, input validation, the payoff and range calculations, and the number formatter. Prices and Greeks were checked against real tastytrade quotes (NVDA, see `SPEC.md`).

## Tech stack
Next.js (App Router) with TypeScript, Tailwind CSS, Recharts and Vitest. Deployed on Vercel, which deploys automatically on every push to `main`.
