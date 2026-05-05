"use client";

import { formatPct, formatUsd } from "@/lib/utils";
import type { CheeseSlug } from "@/lib/types";

type Item = {
  slug: CheeseSlug;
  emoji: string;
  name: string;
  price: number;
  deltaPct: number;
};

export function TickerStrip({ items }: { items: Item[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-ink text-whey">
      <div className="flex w-max animate-marquee gap-10 py-2 px-6 whitespace-nowrap">
        {doubled.map((it, i) => {
          const up = it.deltaPct >= 0;
          return (
            <span key={i} className="flex items-center gap-2 text-sm tabular-nums">
              <span>{it.emoji}</span>
              <span className="font-semibold">{it.name}</span>
              <span>{formatUsd(it.price)}</span>
              <span className={up ? "text-emerald-300" : "text-red-300"}>
                {up ? "▲" : "▼"} {formatPct(it.deltaPct)}
              </span>
              <span className="text-ink/30">·</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
