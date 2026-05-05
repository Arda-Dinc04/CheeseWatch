import Link from "next/link";

export const metadata = {
  title: "Goal - CheeseWatch",
  description: "The CheeseWatch product goal, data boundaries, and build priorities.",
};

const priorities = [
  {
    label: "Price truth",
    detail:
      "Keep verified shelf observations, chain estimates, USDA retail averages, and commodity benchmarks separate in the UI and database.",
  },
  {
    label: "Local usefulness",
    detail:
      "Start with ZIP-level lookup and store maps so a shopper can answer what cheese costs near them without reading a market report.",
  },
  {
    label: "Source integrity",
    detail:
      "Refuse synthetic CME and USDA writes in production until authoritative feeds or audited CSV exports are connected.",
  },
  {
    label: "Operational clarity",
    detail:
      "Expose cron, ingest, schema, and confidence assumptions so the index can be operated without hidden data paths.",
  },
];

const dataLayers = [
  ["Benchmark", "CME/USDA-style national cheese price series used as market reference rows."],
  ["Retail average", "USDA retail dairy averages by national and regional buckets."],
  ["Shelf evidence", "Store-level observations from audits, receipts, CSV imports, or community submissions."],
  ["Coverage map", "ZIP boundaries and cheese-capable stores, with unknown prices left blank."],
];

export default function GoalPage() {
  return (
    <div className="space-y-8">
      <header className="max-w-3xl space-y-3">
        <p className="chip bg-butter/25 border-butter/60 text-ink/70">Product goal</p>
        <h1 className="display text-4xl font-extrabold">Build the cheese economics tracker for America.</h1>
        <p className="text-ink/75 text-lg leading-relaxed">
          CheeseWatch tracks what different cheeses are going for across the market stack: national
          commodity benchmarks, USDA retail averages, and local shelf prices. The product is designed
          to be honest when data is verified, estimated, missing, or still waiting on a source.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {priorities.map((item) => (
          <article key={item.label} className="card">
            <h2 className="display text-xl font-bold">{item.label}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">{item.detail}</p>
          </article>
        ))}
      </section>

      <section className="card">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="display text-2xl font-bold">Data contract</h2>
            <p className="mt-1 text-sm text-ink/65">
              Each layer answers a different economics question and should not be blended silently.
            </p>
          </div>
          <Link href="/map" className="text-sm font-semibold text-cheddar hover:underline">
            View map
          </Link>
        </div>
        <div className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {dataLayers.map(([name, detail]) => (
            <div key={name} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
              <p className="font-semibold text-ink">{name}</p>
              <p className="text-sm leading-relaxed text-ink/70">{detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_20rem]">
        <article className="card">
          <h2 className="display text-2xl font-bold">Definition of complete</h2>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink/75">
            <li>Users can browse national cheese market movement from the homepage.</li>
            <li>Users can compare a chosen ZIP and cheese against retail benchmarks.</li>
            <li>Users can inspect store pins with verified, community, estimated, or unknown status.</li>
            <li>Operators can run protected ingest jobs and understand why synthetic feeds are blocked.</li>
            <li>Supabase tables are protected with RLS and the service role stays server-only.</li>
          </ul>
        </article>
        <aside className="card bg-ink text-whey">
          <p className="text-xs uppercase text-whey/55">Next build target</p>
          <p className="mt-2 display text-2xl font-bold">NYC beta first, national index always visible.</p>
          <p className="mt-3 text-sm leading-relaxed text-whey/70">
            Local shelf coverage is currently the limiting factor. The app must show the national
            market even when a ZIP has no audited store prices yet.
          </p>
        </aside>
      </section>
    </div>
  );
}
