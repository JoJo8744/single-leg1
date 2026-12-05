"use client";

// Draws the payoff chart. No math here: the numbers come from lib/payoff.ts.

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PayoffPoint } from "@/lib/payoff";

// Colors: first two slots of the dataviz skill's colorblind-checked default palette.
// Proper styling comes in step 12.
const EXPIRY_COLOR = "#257de0"; // blue
const TODAY_COLOR = "#f47230"; // orange
const AXIS_COLOR = "#666666";
const GRID_COLOR = "#e7e7e7";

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
    return <p className="text-sm text-gray-500">Enter valid inputs to see the payoff chart.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      {/* top: 30 leaves room above the plot for the "Breakeven" label. */}
      <LineChart data={data} margin={{ top: 30, right: 20, bottom: 20, left: 10 }}>
        <CartesianGrid stroke={GRID_COLOR} />

        <XAxis
          dataKey="spot"
          type="number"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(v: number) => `$${v.toFixed(0)}`}
          stroke={AXIS_COLOR}
          label={{ value: "Spot at expiry ($)", position: "insideBottom", offset: -10 }}
        />
        <YAxis
          stroke={AXIS_COLOR}
          tickFormatter={(v: number) => v.toFixed(0)}
          label={{ value: "P&L ($)", angle: -90, position: "insideLeft" }}
        />

        {/* Hover: shows spot and both P&L values, rounded for display only. */}
        <Tooltip
          labelFormatter={(v) => `Spot $${Number(v).toFixed(2)}`}
          formatter={(v) => `$${Number(v).toFixed(2)}`}
        />
        {/* Below the chart; paddingTop keeps it clear of the x-axis title. */}
        <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: 16 }} />

        {/* Zero line, current spot and breakeven. A line outside the ±20% range is simply not drawn. */}
        <ReferenceLine y={0} stroke={AXIS_COLOR} />
        {/* "Spot" sits at the bottom of its line and "Breakeven" at the top,
            so the two labels can't collide when the lines are close together. */}
        <ReferenceLine
          x={spot}
          stroke={AXIS_COLOR}
          strokeDasharray="2 2"
          label={{ value: "Spot", position: "insideBottom" }}
        />
        <ReferenceLine
          x={breakeven}
          stroke={AXIS_COLOR}
          strokeDasharray="2 2"
          label={{ value: "Breakeven", position: "top" }}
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
  );
}
