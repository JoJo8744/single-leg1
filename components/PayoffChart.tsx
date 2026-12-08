"use client";

// Draws the payoff chart. No math here: the numbers come from lib/payoff.ts.

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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
const TOOLTIP_TEXT = "#e5e5e5";
// Faint background bands: green above zero (profit), red below (loss). The lines keep their own colors.
const PROFIT_FILL = "#0aac23";
const LOSS_FILL = "#dc3c3d";

export default function PayoffChart({
  data,
  spot,
  breakeven,
}: {
  data: PayoffPoint[];
  spot: number;
  breakeven: number;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-neutral-400">Enter valid inputs to see the payoff chart.</p>;
  }

  return (
    // The div sets the height: 250px on a phone, 360px from md up. The chart fills it.
    <div className="h-[250px] w-full md:h-[360px]">
      <ResponsiveContainer width="100%" height="100%">
        {/* top: 24 leaves room above the plot for the "Breakeven" label. */}
        <LineChart data={data} margin={{ top: 24, right: 12, bottom: 16, left: 0 }}>
          {/* Profit/loss bands. A missing y2 / y1 means "to the edge of the chart".
              ifOverflow="hidden": if zero is off the chart, the band is clipped, not dropped. */}
          <ReferenceArea y1={0} fill={PROFIT_FILL} fillOpacity={0.08} ifOverflow="hidden" />
          <ReferenceArea y2={0} fill={LOSS_FILL} fillOpacity={0.08} ifOverflow="hidden" />
          <CartesianGrid stroke={GRID_COLOR} />

          {/* minTickGap: Recharts drops any tick label that would come closer than this to the next one,
              so a narrow (phone) chart automatically shows fewer labels. */}
          <XAxis
            dataKey="spot"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(v: number) => formatMoney(v, 0)}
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

          {/* Hover: shows spot and both P&L values. Recharts defaults to a white box with text in the
              series colors, so every color is set here for the dark theme. */}
          <Tooltip
            labelFormatter={(v) => `Spot ${formatMoney(Number(v))}`}
            formatter={(v) => formatMoney(Number(v))}
            contentStyle={{ background: "#171717", border: "1px solid #404040", borderRadius: 8 }}
            labelStyle={{ color: TOOLTIP_TEXT }}
            itemStyle={{ color: TOOLTIP_TEXT }}
            cursor={{ stroke: "#525252" }}
          />
          {/* Recharts colors legend text in the series color; the formatter makes it neutral grey.
              The small line icon next to it keeps the series color. */}
          <Legend
            verticalAlign="bottom"
            wrapperStyle={{ paddingTop: 16, fontSize: 12 }}
            formatter={(value) => <span style={{ color: TEXT_COLOR }}>{value}</span>}
          />

          {/* Zero line, current spot and breakeven. A line outside the ±20% range is simply not drawn. */}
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
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
