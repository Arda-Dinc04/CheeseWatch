import Link from "next/link";
import { getDataBackendLabel } from "@/lib/supabase/dataBackendLabel";

export const metadata = {
  title: "Agent - CheeseWatch",
  description: "Operator runbook for CheeseWatch data ingestion, confidence, and release checks.",
};

const cronJobs = [
  {
    name: "CME spot",
    route: "/api/cron/cme-spot",
    schedule: "Daily at 06:00 UTC",
    state: "Blocked until an authoritative CME feed is configured.",
  },
  {
    name: "USDA retail",
    route: "/api/cron/usda-retail",
    schedule: "Mondays at 12:00 UTC",
    state: "Blocked until USDA MARS or audited USDA CSV parsing is configured.",
  },
  {
    name: "OSM stores",
    route: "/api/cron/osm-stores",
    schedule: "Sundays at 04:00 UTC",
    state: "Ready when Supabase schema is applied and Overpass is available.",
  },
];

const checks = [
  "Run db/migrations in order before enabling production Supabase reads.",
  "Seed cheeses before importing retail, wholesale, or store observation rows.",
  "Keep SUPABASE_SERVICE_ROLE_KEY off client components and out of git.",
  "Set CRON_SECRET to a random value of at least 16 characters in Vercel.",
  "Do not set ALLOW_SYNTHETIC_INGEST in production.",
];

export default async function AgentPage() {
  const backendLabel = await getDataBackendLabel();

  return (
    <div className="space-y-8">
      <header className="max-w-3xl space-y-3">
        <p className="chip bg-mold/15 border-mold/40 text-ink/70">Agent runbook</p>
        <h1 className="display text-4xl font-extrabold">Operate CheeseWatch without hidden assumptions.</h1>
        <p className="text-ink/75 text-lg leading-relaxed">
          This page is the production ownership surface for the cheese index. It names the data
          jobs, blockers, and release checks an operator should verify before trusting a deployed
          price view.
        </p>
      </header>

      <section className="card">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="display text-2xl font-bold">Backend status</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{backendLabel}</p>
          </div>
          <Link href="/goal" className="text-sm font-semibold text-cheddar hover:underline">
            Product goal
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="display text-2xl font-bold">Cron jobs</h2>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {cronJobs.map((job) => (
            <article key={job.route} className="card">
              <div className="flex items-start justify-between gap-3">
                <h3 className="display text-xl font-bold">{job.name}</h3>
                <code className="rounded bg-ink/5 px-2 py-1 text-xs text-ink/65">{job.route}</code>
              </div>
              <p className="mt-3 text-xs uppercase text-ink/45">{job.schedule}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{job.state}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_20rem]">
        <article className="card">
          <h2 className="display text-2xl font-bold">Release checks</h2>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink/75">
            {checks.map((check) => (
              <li key={check}>{check}</li>
            ))}
          </ul>
        </article>
        <aside className="card">
          <h2 className="display text-xl font-bold">Local commands</h2>
          <div className="mt-4 space-y-2 text-sm">
            <code className="block rounded bg-ink/5 p-2">corepack pnpm typecheck</code>
            <code className="block rounded bg-ink/5 p-2">corepack pnpm build</code>
            <code className="block rounded bg-ink/5 p-2">corepack pnpm dev</code>
          </div>
        </aside>
      </section>
    </div>
  );
}
