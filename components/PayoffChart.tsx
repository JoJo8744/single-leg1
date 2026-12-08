"use client";

// Draws the payoff chart. No math here: the numbers come from lib/payoff.ts.

import { useEffect, useRef, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { PayoffPoint } from "@/lib/payoff";
import { formatMoney } from "@/lib/format";

// Dark-mode steps of the dataviz skill's colorblind-checked palette
// (validated against the card background #171717: all checks pass).
const EXPIRY_COLOR = "#338ced"; // blue
const TODAY_COLOR = "#e76624"; // orange
const TEXT_COLOR = "#9c9c9c"; // ticks, legend, reference-line labels
const AXIS_COLOR = "#474747";
const GRID_COLOR = "#303030";
const TICK_STYLE = { fill: TEXT_COLOR, fontSize: 12 };
// Fill under the expiry line: green where P&L > 0, red where P&L < 0.
const PROFIT_FILL = "#0aac23";
const LOSS_FILL = "#dc3c3d";

export default function PayoffChart({
  data,
  spot,
  breakeven,
  range,
}: {
  data: PayoffPoint[];
  spot: number;
  breakeven: number;
  range: { low: number; high: number; step: number }; // from chartRange in lib/payoff.ts
}) {
  // --- Tooltip open/closed (mainly for phones) ---
  // Recharts keeps the tooltip open after you lift your finger. We track whether it may show,
  // and close it when you tap anywhere OUTSIDE the chart.
  const [tipOpen, setTipOpen] = useState(false);
  const chartBox = useRef<HTMLDivElement>(null); // a handle on the chart's <div>, to ask "was the tap inside?"

  // useEffect runs after the chart is on screen. Here it adds ONE listener to the whole page:
  // "on every tap/click, if it wasn't inside the chart, close the tooltip".
  // The function it returns removes the listener again when the chart disappears (cleanup).
  useEffect(() => {
    function closeIfOutside(e: PointerEvent) {
      if (chartBox.current && !chartBox.current.contains(e.target as Node)) setTipOpen(false);
    }
    document.addEventListener("pointerdown", closeIfOutside);
    return () => document.removeEventListener("pointerdown", closeIfOutside);
  }, []); // [] = set it up once, not on every render

  // (Hooks must come before any early return: React's rule.)
  if (data.length === 0) {
    return <p className="text-sm text-neutral-400">Enter valid inputs to see the payoff chart.</p>;
  }

  // --- X-axis ticks: every step from low to high, e.g. $60, $80, … $160 ---
  // Counting steps (i × step) instead of adding step repeatedly avoids tiny rounding drift.
  const tickCount = Math.round((range.high - range.low) / range.step);
  const xTicks = Array.from({ length: tickCount + 1 }, (_, i) => range.low + i * range.step);
  // Whole dollars ("$120"), or cents if the step is under $1 (a very cheap underlying: "$0.50").
  const tickDecimals = range.step >= 1 ? 0 : 2;

  // --- Where the fill switches from green to red ---
  // The filled area spans from the highest point (top) to the lowest (bottom), always including 0.
  // zeroAt = how far down that span the zero line is: 0 = at the top, 1 = at the bottom.
  const expiryValues = data.map((p) => p.expiry).filter((v): v is number => v !== undefined);
  const top = Math.max(0, ...expiryValues);
  const bottom = Math.min(0, ...expiryValues);
  // Guard: if top − bottom is 0 (every P&L exactly 0), we'd divide by zero, so no fill at all.
  const showFill = top - bottom !== 0;
  const zeroAt = showFill ? top / (top - bottom) : 0;

  return (
    // The div sets the height: 250px on a phone, 360px from md up. The chart fills it.
    // Touching or moving over the chart allows the tooltip; a mouse leaving hides it.
    <div
      ref={chartBox}
      className="h-[250px] w-full md:h-[360px]"
      onPointerDown={() => setTipOpen(true)}
      onPointerMove={() => setTipOpen(true)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setTipOpen(false);
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        {/* ComposedChart: like LineChart, but can also draw the filled Area.
            top: 44 leaves a strip above the plot for the pinned tooltip and the "Breakeven" label. */}
        <ComposedChart data={data} margin={{ top: 44, right: 12, bottom: 16, left: 0 }}>
          <defs>
            {/* Vertical gradient with a hard edge at P&L = 0: green above, red below.
                Two stops at the same offset = an instant switch, no blending. */}
            <linearGradient id="pnl-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset={zeroAt} stopColor={PROFIT_FILL} stopOpacity={0.22} />
              <stop offset={zeroAt} stopColor={LOSS_FILL} stopOpacity={0.22} />
            </linearGradient>
          </defs>

          <CartesianGrid stroke={GRID_COLOR} />

          {/* minTickGap: Recharts drops any tick label that would come closer than this to the next one,
              so a narrow (phone) chart automatically shows fewer labels. */}
          <XAxis
            dataKey="spot"
            type="number"
            domain={[range.low, range.high]}
            ticks={xTicks}
            tickFormatter={(v: number) => formatMoney(v, tickDecimals)}
            stroke={AXIS_COLOR}
            tick={TICK_STYLE}
            minTickGap={24}
            label={{ value: "Spot at expiry", position: "insideBottom", offset: -12, fill: TEXT_COLOR, fontSize: 12 }}
          />
          <YAxis
            stroke={AXIS_COLOR}
            tick={TICK_STYLE}
            tickFormatter={(v: number) => formatMoney(v, 0)}
            tickCount={5}
            minTickGap={8}
            width={64}
          />

          {/* Compact tooltip pinned to the top strip (y: 0), so it slides left/right but never covers the lines.
              active={false} forces it hidden; undefined lets Recharts decide as usual. */}
          <Tooltip
            content={(props) => <CompactTooltip {...props} />}
            position={{ y: 0 }}
            active={tipOpen ? undefined : false}
            cursor={{ stroke: "#525252" }}
            isAnimationActive={false}
          />
          {/* Recharts colors legend text in the series color; the formatter makes it neutral grey.
              The small line icon next to it keeps the series color. */}
          <Legend
            verticalAlign="bottom"
            wrapperStyle={{ paddingTop: 16, fontSize: 12 }}
            formatter={(value) => <span style={{ color: TEXT_COLOR }}>{value}</span>}
          />

          {/* Green/red fill between the expiry line and zero. Drawn first, so the lines sit on top.
              Not in the legend or the tooltip: it's just shading for the "At expiry" line. */}
          {showFill && (
            <Area
              dataKey="expiry"
              baseValue={0}
              stroke="none"
              fill="url(#pnl-fill)"
              legendType="none"
              tooltipType="none"
              isAnimationActive={false}
            />
          )}

          {/* Zero line, current spot and breakeven (lib/payoff.ts makes sure both are inside the range). */}
          <ReferenceLine y={0} stroke={TEXT_COLOR} />
          {/* "Spot" sits at the bottom of its line and "Breakeven" at the top,
              so the two labels can't collide when the lines are close together. */}
          <ReferenceLine
            x={spot}
            stroke={TEXT_COLOR}
            strokeDasharray="2 2"
            label={{ value: "Spot", position: "insideBottom", fill: TEXT_COLOR, fontSize: 12 }}
          />
          <ReferenceLine
            x={breakeven}
            stroke={TEXT_COLOR}
            strokeDasharray="2 2"
            label={{ value: "Breakeven", position: "top", fill: TEXT_COLOR, fontSize: 12 }}
          />

          {/* dot={false}: no circle on each of the 101 points.
              isAnimationActive={false}: otherwise the lines re-animate on every keystroke. */}
          <Line
            dataKey="expiry"
            name="At expiry"
            stroke={EXPIRY_COLOR}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="today"
            name="Today"
            stroke={TODAY_COLOR}
            strokeWidth={2}
            strokeDasharray="6 4" // dashed, so the two lines differ by more than color alone
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// The small tooltip box: two short lines, tiny text on phones.
//   Spot $105.00
//   ● Expiry $500.00 · ● Today $420.00
// The dots carry the line colors; the text stays neutral so it's readable.
function CompactTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  // Number(...): Recharts types values loosely. A missing value becomes NaN, which formatMoney shows as "—".
  const expiry = Number(payload.find((p) => p.dataKey === "expiry")?.value);
  const today = Number(payload.find((p) => p.dataKey === "today")?.value);

  return (
    <div className="rounded-md border border-neutral-700 bg-neutral-900/95 px-2 py-1 text-[11px] leading-snug text-neutral-200 tabular-nums md:text-xs">
      <div className="text-neutral-400">Spot {formatMoney(Number(label))}</div>
      <div className="whitespace-nowrap">
        <span style={{ color: EXPIRY_COLOR }}>●</span> Expiry {formatMoney(expiry)}
        {" · "}
        <span style={{ color: TODAY_COLOR }}>●</span> Today {formatMoney(today)}
      </div>
    </div>
  );
}
