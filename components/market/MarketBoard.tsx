"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PriceTile } from "@/components/ticker/PriceTile";
import { WholesaleVsRetail } from "@/components/charts/WholesaleVsRetail";
import { RangeSelector, RANGES, type RangeKey } from "@/components/charts/RangeSelector";
import { quoteFor } from "@/lib/pricing/quotes";
import { HOMEPAGE_SPOTLIGHT_SLUGS } from "@/lib/market/homeSpotlight";
import type { Cheese, CheeseSlug } from "@/lib/types";

export type CheeseSeries = {
  slug: CheeseSlug;
  /** Multi-resolution series, ascending by date. Recent windows retain daily points. */
  wholesale: { recorded_at: string; price_usd_lb: number }[];
  retail: { recorded_at: string; price_usd_lb: number }[];
};

type Props = {
  cheeses: Cheese[];
  /** Longest-range multi-resolution series per cheese, ascending by date. */
  series: Record<string, CheeseSeries>;
};

export function MarketBoard({ cheeses, series }: Props) {
  const initialSlug =
    HOMEPAGE_SPOTLIGHT_SLUGS.find((s) => cheeses.some((c) => c.slug === s)) ??
    (cheeses[0]?.slug as CheeseSlug) ??
    "cheddar-block";

  const [selected, setSelected] = useState<CheeseSlug>(initialSlug);
  const [range, setRange] = useState<RangeKey>("3M");

  const cheesesSorted = useMemo(
    () => [...cheeses].sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [cheeses],
  );

  const spotlightTilesOrder = useMemo(() => {
    return HOMEPAGE_SPOTLIGHT_SLUGS.flatMap((slug) => cheeses.filter((c) => c.slug === slug));
  }, [cheeses]);

  const tiles = useMemo(
    () =>
      cheeses.map((c) => {
        const s = series[c.slug];
        const w = s?.wholesale ?? [];
        const last = w[w.length - 1]?.price_usd_lb ?? 0;
        const prev = w[w.length - 2]?.price_usd_lb ?? last;
        const deltaPct = prev > 0 ? (last - prev) / prev : 0;
        const sparkValues = w.slice(-30).map((p) => p.price_usd_lb);
        return {
          cheese: c,
          price: last,
          deltaPct,
          sparkValues,
          quote: quoteFor(c.slug as CheeseSlug, deltaPct),
        };
      }),
    [cheeses, series],
  );

  const selectedCheese = cheeses.find((c) => c.slug === selected) ?? cheeses[0];
  const days = RANGES.find((r) => r.key === range)?.days ?? 90;

  const chartData = useMemo(() => {
    const s = series[selectedCheese.slug];
    if (!s) return [];

    const latestDate = s.wholesale.at(-1)?.recorded_at ?? s.retail.at(-1)?.recorded_at;
    if (!latestDate) return [];

    const cutoff = new Date(`${latestDate.slice(0, 10)}T00:00:00.000Z`);
    cutoff.setUTCDate(cutoff.getUTCDate() - days + 1);
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    const w = s.wholesale.filter((point) => point.recorded_at >= cutoffIso);
    const r = s.retail.filter((point) => point.recorded_at >= cutoffIso);
    const stride = Math.max(1, Math.floor(w.length / 240));
    const out: { date: string; wholesale: number; retail: number | null }[] = [];
    let retailIndex = 0;

    for (let i = 0; i < w.length; i += stride) {
      const point = w[i];
      while (retailIndex + 1 < r.length && r[retailIndex + 1].recorded_at <= point.recorded_at) {
        retailIndex += 1;
      }
      const retailPoint = r[retailIndex]?.recorded_at <= point.recorded_at ? r[retailIndex] : null;
      const date = days >= 365 ? point.recorded_at.slice(0, 7) : point.recorded_at.slice(5);
      out.push({
        date,
        wholesale: point.price_usd_lb,
        retail: retailPoint?.price_usd_lb ?? null,
      });
    }
    return out;
  }, [selectedCheese.slug, series, days]);

  const chartRetailOnly = selectedCheese.data_tier === "retail";

  const selectedTile = tiles.find((t) => t.cheese.slug === selected) ?? tiles[0];

  return (
    <div className="space-y-8">
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="display text-2xl font-bold">Cheese index</h2>
            <p className="text-sm text-ink/60 mt-1">Pick a cheese to compare benchmark and retail movement.</p>
          </div>
          <span className="chip bg-ink/5 border-ink/10 text-ink/60 whitespace-nowrap">Benchmark · $/lb</span>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {spotlightTilesOrder.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelected(c.slug as CheeseSlug)}
              className={
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium border transition " +
                (selected === c.slug
                  ? "bg-ink text-whey border-ink shadow-sm"
                  : "bg-whey text-ink/80 border-ink/12 hover:border-ink/25 hover:bg-butter/20")
              }
              aria-pressed={selected === c.slug}
            >
              <span className="text-lg leading-none" aria-hidden>
                {c.emoji}
              </span>
              <span className="truncate max-w-[10rem] sm:max-w-none">{c.display_name}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label htmlFor="cheese-market-all" className="text-xs font-medium text-ink/55 whitespace-nowrap">
            Other markets
          </label>
          <select
            id="cheese-market-all"
            value={selected}
            onChange={(e) => setSelected(e.target.value as CheeseSlug)}
            title="Browse all cheese markets"
            className="rounded-full border border-ink/15 bg-whey px-4 py-2 text-sm font-medium text-ink min-w-[10rem] sm:min-w-[14rem] outline-none focus:ring-2 focus:ring-cheddar hover:border-ink/25 flex-1 sm:flex-none"
          >
            {cheesesSorted.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.display_name}
              </option>
            ))}
          </select>
        </div>

        {selectedTile ? (
          <div className="flex flex-col items-center gap-3 max-w-lg mx-auto">
            <PriceTile
              slug={selectedTile.cheese.slug as CheeseSlug}
              name={selectedTile.cheese.display_name}
              emoji={selectedTile.cheese.emoji}
              price={selectedTile.price}
              deltaPct={selectedTile.deltaPct}
              series={selectedTile.sparkValues}
              quote={selectedTile.quote}
              onSelect={setSelected}
              selected
            />
            <Link
              href={`/cheese/${selectedTile.cheese.slug}`}
              className="text-xs font-medium text-cheddar hover:underline"
            >
              Open full profile · {selectedTile.cheese.display_name}
            </Link>
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="display text-xl font-bold">
            <span className="mr-2">{selectedCheese.emoji}</span>
            {selectedCheese.display_name} — benchmark vs. retail
          </h2>
          <RangeSelector value={range} onChange={setRange} />
        </div>
        <WholesaleVsRetail
          data={chartData}
          title=""
          hideHeader
          retailLabel={chartRetailOnly ? "Retail (USDA Retail Dairy)" : undefined}
          wholesaleLabel={chartRetailOnly ? "Illustrative benchmark" : "Benchmark"}
          footnote={
            chartRetailOnly
              ? "USDA Retail Dairy tracks national averages for this category. The darker line is a synthetic wholesale curve for visualization only—not a commodity fix—until wholesale feeds match this SKU."
              : "This chart is the national benchmark layer. Local NYC store prices appear on ZIP maps when verified or estimated."
          }
        />
      </section>
    </div>
  );
}
