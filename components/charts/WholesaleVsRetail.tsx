"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "@/lib/utils";

type Row = { date: string; wholesale: number; retail: number | null };

const RETAIL_STROKE = "#B8322A";
const WHOLESALE_STROKE = "#14110E";

const defaultCaption =
  "The gap between the lines is what your grocery store keeps. Cheese has one of the most transparent wholesale prices in the supermarket.";

export function WholesaleVsRetail({
  data,
  title,
  hideHeader = false,
  retailLabel = "Retail (USDA)",
  wholesaleLabel = "Wholesale (CME / NDPSR)",
  footnote,
}: {
  data: Row[];
  title: string;
  hideHeader?: boolean;
  retailLabel?: string;
  wholesaleLabel?: string;
  /** Replaces the default caption below the chart when set. */
  footnote?: string;
}) {
  const caption = footnote ?? defaultCaption;

  return (
    <div className="card">
      {!hideHeader ? (
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <h2 className="display text-xl font-semibold">{title}</h2>
          <div className="flex items-center gap-3 text-xs text-ink/60">
            <Legend dot={RETAIL_STROKE} label={retailLabel} />
            <Legend dot={WHOLESALE_STROKE} label={wholesaleLabel} />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-3 mb-2 text-xs text-ink/60 flex-wrap">
          <Legend dot={RETAIL_STROKE} label={retailLabel} />
          <Legend dot={WHOLESALE_STROKE} label={wholesaleLabel} />
        </div>
      )}
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="retailFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={RETAIL_STROKE} stopOpacity={0.34} />
                <stop offset="100%" stopColor={RETAIL_STROKE} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="wholesaleFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={WHOLESALE_STROKE} stopOpacity={0.24} />
                <stop offset="100%" stopColor={WHOLESALE_STROKE} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(26,20,16,0.1)" strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
              width={48}
            />
            <Tooltip
              contentStyle={{
                background: "#FFFCF3",
                border: "1px solid rgba(26,20,16,0.12)",
                borderRadius: 12,
                fontSize: 12,
              }}
              formatter={(v: number) => formatUsd(v)}
            />
            <Area
              type="monotone"
              dataKey="retail"
              stroke={RETAIL_STROKE}
              strokeWidth={2.75}
              fill="url(#retailFill)"
            />
            <Area
              type="monotone"
              dataKey="wholesale"
              stroke={WHOLESALE_STROKE}
              strokeWidth={2.75}
              fill="url(#wholesaleFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-xs text-ink/60">{caption}</p>
    </div>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 max-w-[11rem] sm:max-w-none">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
      <span>{label}</span>
    </span>
  );
}
