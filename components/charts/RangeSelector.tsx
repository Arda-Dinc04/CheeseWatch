"use client";

import { cn } from "@/lib/utils";

export const RANGES = [
  { key: "1W", days: 7 },
  { key: "1M", days: 30 },
  { key: "3M", days: 90 },
  { key: "6M", days: 180 },
  { key: "1Y", days: 365 },
  { key: "5Y", days: 1825 },
  { key: "10Y", days: 3650 },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

export function RangeSelector({
  value,
  onChange,
}: {
  value: RangeKey;
  onChange: (k: RangeKey) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-ink/5 p-1 text-xs font-medium">
      {RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          onClick={() => onChange(r.key)}
          className={cn(
            "rounded-full px-3 py-1 transition",
            value === r.key ? "bg-ink text-whey shadow-sm" : "text-ink/60 hover:text-ink",
          )}
        >
          {r.key}
        </button>
      ))}
    </div>
  );
}
