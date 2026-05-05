import { getCheeses, getRetailSeries, getWholesaleSeries } from "@/lib/data";
import { TickerStrip } from "@/components/ticker/TickerStrip";
import { MarketBoard, type CheeseSeries } from "@/components/market/MarketBoard";
import { HeroLocateActions } from "@/components/home/HeroLocateActions";
import { DataConfidenceBadges } from "@/components/trust/DataConfidenceBadges";
import { HOMEPAGE_SPOTLIGHT_SLUGS } from "@/lib/market/homeSpotlight";
import type { CheeseSlug } from "@/lib/types";

export const revalidate = 600;

const FULL_DAYS = 3650; // 10 years
const DAILY_WINDOW_DAYS = 180;
const WEEKLY_WINDOW_DAYS = 1825;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

type SeriesPoint = { recorded_at: string; price_usd_lb: number };

function toUtcDayMs(isoDate: string) {
  const parsed = Date.parse(`${isoDate.slice(0, 10)}T00:00:00.000Z`);
  return Number.isFinite(parsed) ? parsed : 0;
}

function compressSeries(points: SeriesPoint[]): SeriesPoint[] {
  if (points.length <= 500) return points;

  const latestMs = toUtcDayMs(points[points.length - 1].recorded_at);
  const out: SeriesPoint[] = [];
  const seenWeekly = new Set<number>();
  const seenMonthly = new Set<string>();

  for (const point of points) {
    const pointMs = toUtcDayMs(point.recorded_at);
    const ageDays = Math.max(0, Math.floor((latestMs - pointMs) / MS_PER_DAY));

    if (ageDays <= DAILY_WINDOW_DAYS) {
      out.push(point);
      continue;
    }

    if (ageDays <= WEEKLY_WINDOW_DAYS) {
      const weekKey = Math.floor(pointMs / (MS_PER_DAY * 7));
      if (!seenWeekly.has(weekKey)) {
        seenWeekly.add(weekKey);
        out.push(point);
      }
      continue;
    }

    const monthKey = point.recorded_at.slice(0, 7);
    if (!seenMonthly.has(monthKey)) {
      seenMonthly.add(monthKey);
      out.push(point);
    }
  }

  return out;
}

export default async function HomePage() {
  const cheeses = await getCheeses();

  // Fetch through the unified data layer so configured Supabase rows are used,
  // then compress before crossing the Server Component -> Client Component boundary.
  const seriesEntries = await Promise.all(cheeses.map(async (c) => {
    const slug = c.slug as CheeseSlug;
    const wholesale = (await getWholesaleSeries(slug, FULL_DAYS)).map((p) => ({
      recorded_at: p.recorded_at,
      price_usd_lb: p.price_usd_lb,
    }));
    const retail = (await getRetailSeries(slug, "national", FULL_DAYS)).map((p) => ({
      recorded_at: p.recorded_at,
      price_usd_lb: p.price_usd_lb,
    }));
    return [slug, { slug, wholesale: compressSeries(wholesale), retail: compressSeries(retail) }] as const;
  }));
  const series: Record<string, CheeseSeries> = Object.fromEntries(seriesEntries);

  const tickerItems = HOMEPAGE_SPOTLIGHT_SLUGS.flatMap((slug) => {
    const c = cheeses.find((x) => x.slug === slug);
    if (!c) return [];
    const w = series[c.slug].wholesale;
    const last = w.at(-1)?.price_usd_lb;
    if (last == null) return [];
    const prev = w.at(-2)?.price_usd_lb ?? last;
    return [
      {
        slug: c.slug as CheeseSlug,
        emoji: c.emoji,
        name: c.display_name,
        price: last,
        deltaPct: prev > 0 ? (last - prev) / prev : 0,
      },
    ];
  });

  const cheddar = tickerItems.find((item) => item.slug === "cheddar-block") ?? tickerItems[0];
  const biggestMove = [...tickerItems].sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct))[0];
  const latestRetail = series["cheddar-block"]?.retail.at(-1)?.price_usd_lb ?? 0;
  const latestWholesale = cheddar?.price ?? 0;
  const markup = latestWholesale > 0 ? latestRetail / latestWholesale : 0;

  return (
    <div className="space-y-10">
      <TickerStrip items={tickerItems} />

      <section className="text-center space-y-5 pt-2">
        <p className="chip bg-butter/30 border-butter/60 text-ink/80">Cheese price index · NYC beta</p>
        <h1 className="display text-5xl sm:text-6xl font-extrabold tracking-tight max-w-3xl mx-auto">
          Track cheese prices from commodity market to grocery shelf.
        </h1>
        <p className="text-lg text-ink/70 max-w-2xl mx-auto">
          CheeseWatch compares national benchmarks with local shelf prices so you can see what cheese is going
          for, why it moved, and whether a store price looks fair.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto text-left">
          <IndexStat label="Cheddar benchmark" value={cheddar ? `$${cheddar.price.toFixed(2)}/lb` : "Pending"} note="national market reference" />
          <IndexStat
            label="Biggest mover"
            value={biggestMove ? `${biggestMove.deltaPct >= 0 ? "+" : ""}${(biggestMove.deltaPct * 100).toFixed(1)}%` : "Pending"}
            note={biggestMove?.name ?? "benchmark series"}
          />
          <IndexStat label="Retail gap" value={markup > 0 ? `${markup.toFixed(1)}x` : "Pending"} note="retail vs benchmark" />
        </div>
        <div className="pt-2">
          <HeroLocateActions />
          <p className="text-xs text-ink/50 mt-3 text-center">
            Store-level shelf prices are NYC beta. Unknown prices stay unknown until audited or estimated.
          </p>
        </div>
      </section>

      <DataConfidenceBadges />
      <MarketBoard cheeses={cheeses} series={series} />
    </div>
  );
}

function IndexStat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-whey/80 p-4">
      <p className="text-xs uppercase tracking-wide text-ink/45">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-ink/55">{note}</p>
    </div>
  );
}
