import { notFound } from "next/navigation";
import { WholesaleVsRetail } from "@/components/charts/WholesaleVsRetail";
import { Sparkline } from "@/components/ticker/Sparkline";
import { getCheeseBySlug, getCheeses, getLatestWholesale, getRetailSeries } from "@/lib/data";
import { formatPct, formatUsd } from "@/lib/utils";
import { quoteFor } from "@/lib/pricing/quotes";
import { MOCK_CHEESES } from "@/lib/mock/data";
import type { CheeseSlug } from "@/lib/types";

export const revalidate = 600;

export async function generateStaticParams() {
  return MOCK_CHEESES.map((c) => ({ slug: c.slug }));
}

export default async function CheeseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cheese = await getCheeseBySlug(slug as CheeseSlug);
  if (!cheese) notFound();

  const { last, deltaPct, series } = await getLatestWholesale(cheese.slug as CheeseSlug);
  const retail = await getRetailSeries(cheese.slug as CheeseSlug, "national", 90);
  const chart = series.map((w, i) => ({
    date: w.recorded_at.slice(5),
    wholesale: w.price_usd_lb,
    retail: retail[i]?.price_usd_lb ?? null,
  }));
  const latestRetail = retail[retail.length - 1]?.price_usd_lb ?? 0;
  const markup = latestRetail / last.price_usd_lb;

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink/60 capitalize">{cheese.category} market page</p>
          <h1 className="display text-5xl font-extrabold">
            <span className="mr-2">{cheese.emoji}</span>
            {cheese.display_name}
          </h1>
          {cheese.blurb ? <p className="mt-2 text-ink/70 max-w-xl">{cheese.blurb}</p> : null}
        </div>
        <div className="flex flex-col items-end">
          <p className="text-4xl font-bold tabular-nums">{formatUsd(last.price_usd_lb)}</p>
          <p className="text-xs text-ink/60">benchmark, $/lb</p>
          <span
            className={
              "chip mt-1 " +
              (deltaPct >= 0
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : "bg-red-100 text-red-800 border-red-200")
            }
          >
            {deltaPct >= 0 ? "▲" : "▼"} {formatPct(deltaPct)}
          </span>
          <div className="mt-2">
            <Sparkline values={series.map((p) => p.price_usd_lb).slice(-30)} positive={deltaPct >= 0} width={140} height={36} />
          </div>
        </div>
      </header>

      <p className="italic text-ink/70 text-lg">{quoteFor(cheese.slug as CheeseSlug, deltaPct)}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="National retail avg" value={formatUsd(latestRetail)} />
        <Stat label="Benchmark → retail gap" value={`${markup.toFixed(1)}x`} />
        <Stat
          label="Benchmark move"
          value={`${deltaPct >= 0 ? "+" : ""}${formatPct(deltaPct)}`}
          tone={deltaPct >= 0 ? "good" : "bad"}
        />
      </div>

      <WholesaleVsRetail
        data={chart}
        title="Benchmark vs. retail · last 90 days"
        retailLabel={cheese.data_tier === "retail" ? "Retail (USDA Retail Dairy)" : undefined}
        wholesaleLabel={cheese.data_tier === "retail" ? "Illustrative benchmark" : "Benchmark"}
        footnote={
          cheese.data_tier === "retail"
            ? "USDA Retail Dairy tracks national averages for this category. The darker line is a synthetic wholesale curve for visualization only—not a commodity fix—until wholesale feeds match this SKU."
            : "This is the national benchmark layer. Local NYC shelf prices appear on ZIP maps when verified or estimated."
        }
      />

      {cheese.fun_fact ? (
        <div className="card max-w-2xl">
          <h3 className="display text-lg font-semibold mb-1">Fun fact</h3>
          <p className="text-ink/80">{cheese.fun_fact}</p>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-ink/50">{label}</p>
      <p
        className={
          "mt-1 text-2xl font-bold tabular-nums " +
          (tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-cheddar" : "")
        }
      >
        {value}
      </p>
    </div>
  );
}
