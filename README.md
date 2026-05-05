# 🧀 CheeseWatch

Trusted cheese price index for consumers. Track national benchmarks, retail gaps, and local shelf prices with verified, estimated, and unknown data clearly labeled.

## Stack

- **Next.js 15** (App Router, RSC) on **Vercel**
- **Supabase** — Postgres + Auth + Storage + PostGIS for geo
- **Tailwind** + **Framer Motion** for the UI, **Recharts** for charts
- **MapLibre GL** + free OpenStreetMap tiles for the map
- **Zod** for input validation

## Run it locally

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

The app **runs without Supabase configured** — it falls back to deterministic mock data so you can poke the UI immediately. Wire up Supabase when you want real submissions and persisted ingest.

## Wire up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor run, in order:
   - `db/migrations/0001_init.sql`
   - `db/migrations/0002_wholesale_series_fn.sql` (`get_wholesale_series`)
   - `db/migrations/0003_nyc_zip_price_data.sql` (NYC ZIP areas + curated price observations)
   - `db/migrations/0004_nyc_store_source_keys.sql` (source IDs for citywide imports)
   - `db/seed/cheeses.sql`
   - `db/seed/nyc_zip_areas.sql`
   - `db/seed/nyc_curated_stores_prices.sql`
3. Create a Storage bucket named `submissions` (public read).
4. Fill `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   CRON_SECRET=... # at least 16 random characters; never use change-me
   ```
5. (Optional) Run the ingest scripts once to fill reference tables:
   ```bash
   pnpm ingest:nyc   # official NYC MODZCTA + NYS retail food store license data
   pnpm backfill:store-curation
   pnpm export:price-template data/nyc-cheese-prices.csv
   pnpm import:store-prices data/nyc-cheese-prices.csv
   pnpm import:chain-prices data/nyc-chain-cheese-prices.csv
   ```

   `ingest:nyc` stores the full five-borough market directory and ZIP polygons in Supabase. Exact
   shelf prices are imported separately from audited observations/receipts using the CSV shape in
   `data/nyc-cheese-prices.example.csv`.
   Chain-level estimates use the CSV shape in `data/nyc-chain-cheese-prices.example.csv` and are
   shown as estimates in the map; store-level verified observations override them.

   `pnpm ingest:cme` and `pnpm ingest:usda` intentionally refuse to write data until they are wired
   to authoritative CME/USDA feeds. For local demos only, set `ALLOW_SYNTHETIC_INGEST=1`.

## Deploy

```bash
vercel link
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add CRON_SECRET
vercel deploy
```

`vercel.json` already declares the three cron jobs. Vercel automatically sends `CRON_SECRET` as
`Authorization: Bearer <value>` for cron invocations, and the route handlers reject missing or weak
cron secrets.

## Layout

```
app/                  Next.js routes
  page.tsx              Home (ticker, tiles, chart, zip form)
  zip/[zip]/            Local fairness verdict
  map/                  MapLibre store map
  submit/               Price submission form
  cheese/[slug]/        Per-cheese detail
  about/                What this thing is
  goal/                 Product goal and definition of complete
  agent/                Operator runbook for ingest, schema, and release checks
  api/cron/             Three protected ingest endpoints
  api/submissions/      POST a price
  api/stores/nearby/    GET nearby stores (edge runtime)
  og/zip/[zip]/         Generated social card
components/           Tiles, charts, map, badges, forms
lib/
  data.ts               Unified read API (Supabase or mock)
  supabase/             server / client / admin
  pricing/              fairness logic + jokes
  ingest/               cme | usda | osm
  mock/                 fallback data so dev works without Supabase
db/migrations/        SQL — PostGIS schema, RLS, helpers
db/seed/              Cheese catalog
scripts/              tsx CLI wrappers around lib/ingest
```

## Things deliberately NOT in v1

- Native app
- Price-drop notifications
- Recipes / pairings / quizzes
- i18n
- User profiles beyond email + display name

## Data sources

- **USDA AMS Dairy Market News** — weekly NDPSR cheddar prices
- **USDA Retail Dairy Prices** — bi-weekly national/regional retail averages
- **CME daily spot** — block & barrel cheddar
- **OpenStreetMap** — store directory seed, via Overpass API
- **You** — community submissions

The CME/USDA fetchers are guarded in `lib/ingest/*` so production runs do not accidentally write
synthetic prices. Wire them to a licensed CME feed, USDA AMS My Market News/MARS, or audited CSV
exports before treating block/barrel or USDA retail rows as authoritative.

---

Made with curdled affection. Not investment advice. Definitely cheese advice.
