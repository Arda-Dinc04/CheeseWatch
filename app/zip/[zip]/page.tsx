import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCheeses,
  getLatestWholesale,
  getNationalRetail,
  getNearbyStores,
  getRegionalRetailUsd,
  getSubmissionRollupForStores,
  zipCentroid,
} from "@/lib/data";
import { classifyFairness, fairnessMeta, zipToRegion } from "@/lib/pricing/fairness";
import { FairnessBadge } from "@/components/fairness/Badge";
import { ZipForm } from "@/components/zip/ZipForm";
import { ZipCheesePicker } from "@/components/zip/ZipCheesePicker";
import { formatPct, formatUsd } from "@/lib/utils";
import type { CheeseSlug } from "@/lib/types";

export const revalidate = 600;

function regionCardTitle(zip: string) {
  const r = zipToRegion(zip);
  if (r === "national") return "Regional USDA";
  const map: Record<string, string> = {
    northeast: "Regional USDA · Northeast",
    midwest: "Regional USDA · Midwest",
    south: "Regional USDA · South",
    west: "Regional USDA · West",
  };
  return map[r] ?? "Regional USDA";
}

type Props = {
  params: Promise<{ zip: string }>;
  searchParams?: Promise<{ cheese?: string }>;
};

export default async function ZipPage({ params, searchParams }: Props) {
  const { zip } = await params;
  if (!/^\d{5}$/.test(zip)) notFound();

  const sp = (await searchParams) ?? {};
  const cheeses = await getCheeses();
  const cheeseParam =
    typeof sp.cheese === "string" && cheeses.some((c) => c.slug === sp.cheese)
      ? (sp.cheese as CheeseSlug)
      : ("cheddar-block" as CheeseSlug);

  const featured = cheeses.find((c) => c.slug === cheeseParam) ?? cheeses[0];

  const center = zipCentroid(zip);
  const stores = await getNearbyStores(center.lat, center.lng, 8);
  const storeIds = stores.map((s) => s.id);

  const nationalRetailUsd = await getNationalRetail(featured.slug as CheeseSlug);
  const regionalUsd = await getRegionalRetailUsd(featured.slug as CheeseSlug, zip);
  const compareBenchmarkUsd = regionalUsd ?? nationalRetailUsd;

  let wholesaleUsd: number | null = null;
  if (featured.data_tier === "wholesale") {
    const lw = await getLatestWholesale(featured.slug as CheeseSlug);
    wholesaleUsd = lw.last.price_usd_lb;
  }

  const rollups = await getSubmissionRollupForStores(storeIds, featured.slug as CheeseSlug);

  const rows = stores.map((s) => {
    const rollup = rollups.get(s.id);
    const price = rollup?.latestUsd ?? null;
    const fairness = price ? classifyFairness(price, compareBenchmarkUsd) : null;
    const delta = price ? (price - compareBenchmarkUsd) / compareBenchmarkUsd : null;
    return { store: s, price, fairness, delta, rollup };
  });

  const withPrice = rows.filter((r) => r.price !== null);
  const avgDelta =
    withPrice.length > 0
      ? withPrice.reduce((acc, r) => acc + (r.delta ?? 0), 0) / withPrice.length
      : 0;
  const indexFairness = classifyFairness(compareBenchmarkUsd * (1 + avgDelta), compareBenchmarkUsd);
  const indexMeta = fairnessMeta[indexFairness];

  const storeCountWithTips = storeIds.filter((id) => (rollups.get(id)?.count ?? 0) > 0).length;
  const compLabelShort =
    regionalUsd != null
      ? "regional (" + zipToRegion(zip) + ")"
      : "national";

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="space-y-3">
          <p className="text-sm text-ink/60">{center.city}</p>
          <h1 className="display text-4xl font-extrabold">
            Cheese Index for <span className="text-cheddar">{zip}</span>
          </h1>
          <ZipCheesePicker zip={zip} cheeses={cheeses} selectedSlug={featured.slug} />
        </div>
        <div className="flex items-center gap-2">
          <FairnessBadge fairness={indexFairness} size="lg" />
          <span className="text-sm text-ink/60 tabular-nums">
            avg {avgDelta >= 0 ? "+" : ""}
            {formatPct(avgDelta)} vs {compLabelShort} USDA retail
          </span>
        </div>
      </div>

      <div className="card flex flex-col gap-3">
        <p className="text-sm text-ink/80">
          Transparency snapshot for{" "}
          <strong className="whitespace-nowrap">
            {featured.emoji} {featured.display_name}
          </strong>
          . Crowd prices vs USDA retail benchmarks; wholesale headline where we have a commodity feed.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm border-t border-ink/8 pt-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/45">National USDA retail</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatUsd(nationalRetailUsd)}/lb</p>
          </div>
          {regionalUsd != null ? (
            <div>
              <p className="text-xs uppercase tracking-wide text-ink/45">{regionCardTitle(zip)}</p>
              <p className="text-lg font-bold tabular-nums mt-1">{formatUsd(regionalUsd)}/lb</p>
            </div>
          ) : (
            <div className="text-xs text-ink/50 flex items-end pb-1">
              No regional USDA row for this SKU yet—we compare fairness to national retail.
            </div>
          )}
          {wholesaleUsd != null ? (
            <div>
              <p className="text-xs uppercase tracking-wide text-ink/45">Wholesale headline</p>
              <p className="text-lg font-bold tabular-nums mt-1">{formatUsd(wholesaleUsd)}/lb</p>
              <p className="text-[11px] text-ink/45 mt-0.5">{featured.source_label}</p>
            </div>
          ) : (
            <div className="text-xs text-ink/55 flex items-end pb-1">
              Retail-category cheese (no headline wholesale commodity in our DB yet).
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-wide text-ink/45">Crowd coverage</p>
            <p className="text-lg font-bold mt-1">
              {storeCountWithTips}/{stores.length}{" "}
              <span className="font-normal text-ink/60 text-base">nearby stores with tips</span>
            </p>
          </div>
        </div>
        <p className="text-xs text-ink/55">
          {indexMeta.emoji} Badges classify each reported price vs{" "}
          <strong>{regionalUsd != null ? `${zipToRegion(zip)} regional` : "national"} USDA</strong>.
        </p>
      </div>

      <section>
        <h2 className="display text-xl font-bold mb-3">Nearby stores</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rows.map(({ store, price, fairness, delta, rollup }) => (
            <li key={store.id} className="card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="display text-lg font-semibold leading-tight">{store.name}</h3>
                  <p className="text-xs text-ink/60">
                    {store.address}
                    {store.city ? `, ${store.city}` : ""}
                  </p>
                  <p className="text-xs text-ink/50 capitalize">{store.type.replace("_", " ")}</p>
                </div>
                {fairness ? (
                  <FairnessBadge fairness={fairness} />
                ) : (
                  <span className="chip bg-ink/5 border-ink/10 text-ink/60">No data</span>
                )}
              </div>
              {price !== null ? (
                <>
                  <p className="text-sm">
                    <strong>{formatUsd(price)}/lb</strong>{" "}
                    <span className="text-ink/50 tabular-nums">
                      ({(delta ?? 0) >= 0 ? "+" : ""}
                      {formatPct(delta ?? 0)} vs USDA comp)
                    </span>
                  </p>
                  {rollup && rollup.count > 1 ? (
                    <p className="text-xs text-ink/55">
                      {rollup.count} community prices · spread {formatUsd(rollup.minUsd)}–
                      {formatUsd(rollup.maxUsd)}/lb
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-ink/50">
                  No submissions yet —{" "}
                  <Link className="underline" href="/submit">
                    add one
                  </Link>
                  .
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="display text-lg font-semibold mb-2">Try another zip</h2>
        <ZipForm />
      </section>

      <section>
        <Link
          href={`/map?zip=${zip}&cheese=${encodeURIComponent(featured.slug)}`}
          className="inline-flex items-center gap-2 rounded-full bg-butter/40 hover:bg-butter/60 px-4 py-2 text-sm font-semibold transition"
        >
          🗺️ See these stores on the map
        </Link>
      </section>
    </div>
  );
}
