# CLAUDE.md

## Who you're working with
The owner is a **beginner** returning to coding after a break, with strong **options trading** knowledge (trades on tastytrade). Explain code in plain language, connect it to trading concepts where it helps, and keep solutions simple. Avoid clever abstractions, extra libraries or patterns they haven't seen unless there's a clear reason, and say why when you do.

They are learning to **read and supervise AI-written code**. After each change, give a short summary of what you did and a checklist of things they should find and verify in the code themselves.

## Project
Single-leg options calculator: Black-Scholes price, Greeks and a payoff chart. It's a warm-up for a larger options strategy platform; the math engine in `lib/` will be reused there.

- **Stack:** Next.js (App Router) + TypeScript + Tailwind, deployed on Vercel (auto-deploys on push to `main`).
- **Spec:** `SPEC.md`. Read it before building anything. It defines every input, output, unit, default and convention. If a request conflicts with the spec, point it out instead of silently deviating.
- **OS:** Windows, PowerShell. Give commands that work there.

## Build plan and status
| Step | Task | Status | How to use AI |
|---|---|---|---|
| 1 | Next.js + Tailwind project, deployed to Vercel | ✅ done | — |
| 2 | React state warm-up (C→F converter) | ✅ done | — |
| 3 | Spec (`SPEC.md`) | ✅ done | — |
| 4 | Black-Scholes pricing function | ✅ done | — |
| 5 | Greeks functions | ✅ done | — |
| 6 | Tests (`lib/blackScholes.test.ts`) | ✅ done | — |
| 7 | Input form wired to state | ✅ done | AI scaffolds, owner reads it through |
| 8 | Results display: cards for price and each Greek, live updates | ✅ done | Heavy AI |
| 9 | Payoff chart with Recharts | ✅ done | Heavy AI |
| 10 | Call/Put and Long/Short toggles, quantity | ✅ done | AI codes, owner verifies signs flip correctly for shorts |
| 11 | Edge cases and validation (no NaN, T = 0) | ✅ done | AI finds cases, owner decides behavior |
| 12 | Tailwind styling and mobile layout | ✅ done | Heavy AI |
| 13 | Deploy and compare with a real trade on tastytrade | **next** | Owner |

Do one step at a time. Update the status column in this file when a step is finished.

## File structure
```
app/
  layout.tsx          root layout (leave as is)
  page.tsx            homepage; should only render <OptionsCalculator />
components/
  OptionsCalculator.tsx  inputs + state; validates via lib/validate.ts, renders <Results /> only if valid
  Results.tsx            result cards, payoff chart, max profit/loss (gets valid inputs only)
  ResultCard.tsx, PayoffChart.tsx, SegmentedToggle.tsx
lib/                     pure functions, each with a *.test.ts next to it
  blackScholes.ts     math engine (owner wrote it by hand)
  pricing.ts          wrapper: Black-Scholes when T > 0, expiry rules when T = 0
  payoff.ts           toPosition (the only × 100 × qty × direction), chart data, breakeven, max P/L
  validate.ts         all input validation + toMathUnits (the only % / 100 and days / 365)
  format.ts           formatNumber + formatMoney ($9,500.00, $1.25M): the only display rounding; NaN/Infinity/null -> "—", no "-0.00"
SPEC.md
```

## The math engine (`lib/blackScholes.ts`)
Exported functions (all inputs in **math units**):
```
normPdf(x), normCdf(x)
d1(S, K, T, r, sigma), d2(S, K, T, r, sigma)
optionPrice(S, K, T, r, sigma, type)
delta(S, K, T, r, sigma, type)
gamma(S, K, T, r, sigma)
vega(S, K, T, r, sigma)
theta(S, K, T, r, sigma, type)
rho(S, K, T, r, sigma, type)
```
- `S` spot, `K` strike, `T` years (days / 365), `r` rate as decimal (0.04), `sigma` IV as decimal (0.555), `type` is `"call" | "put"`.
- Every function returns **per share** values for a **long** position. Theta is per day, vega per 1 vol point, rho per 1% rate.

**Rules:**
- Do **not** change this file unless the owner asks. The owner wrote it as a learning exercise; don't refactor it for style.
- Only `lib/pricing.ts` (and tests) may import `lib/blackScholes.ts`. Everything else gets prices and Greeks from `pricing.ts`.
- After any change to `lib/`, run `npm test`. All tests must pass.
- No rounding in the math. Round only when displaying, and only through `formatNumber` / `formatMoney` in `lib/format.ts`.

## Conventions (from SPEC.md)
- Users type **percentages** (IV 55.5, rate 4); divide by 100 right before calling the math.
- Days to expiry: calendar days, **decimals allowed** (3.27); T = days / 365.
- Convert to position values in the UI only: × 100 × quantity × (+1 long / −1 short).
- Short positions flip the sign of all position Greeks and of P&L / position value, not of the option's price.
- Input state holds strings (controlled inputs); parse and validate them only through `validateInputs` in `lib/validate.ts` (strict `Number()`, comma accepted as decimal).
- Never show `NaN` to the user; show a message instead.
- Components with state or event handlers need `"use client"` at the top.
- Use the `@/` import alias (e.g. `import { optionPrice } from "@/lib/blackScholes"`).

## Commands
- `npm run dev`: local dev server at http://localhost:3000
- `npm test`: run the math tests
- Installs: `.npmrc` may be needed with `legacy-peer-deps=true` if npm reports ERESOLVE conflicts.

## Git
The owner commits and pushes themselves. Don't commit unless asked. When a step is done, suggest a commit message.