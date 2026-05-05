-- CheeseWatch v3 — NYC ZIP areas and curated store-level prices

alter table stores
  add column if not exists data_source text not null default 'osm',
  add column if not exists verified_at timestamptz,
  add column if not exists is_curated boolean not null default false;

create index if not exists idx_stores_curated_zip
  on stores (zip, is_curated);

create unique index if not exists idx_stores_curated_name_zip
  on stores (lower(name), zip)
  where is_curated = true;

create table if not exists zip_areas (
  zip              text primary key,
  city             text not null,
  state            text not null default 'NY',
  centroid_lat     double precision not null,
  centroid_lng     double precision not null,
  bbox             jsonb not null,
  boundary_geojson jsonb not null,
  source           text not null,
  updated_at       timestamptz not null default now()
);

create table if not exists store_price_observations (
  id            uuid primary key default gen_random_uuid(),
  store_id      uuid not null references stores(id) on delete cascade,
  cheese_id     uuid not null references cheeses(id) on delete cascade,
  price_usd_lb  numeric(8,4) not null check (price_usd_lb > 0 and price_usd_lb < 1000),
  unit_label    text not null default '$/lb',
  observed_at   date not null,
  source_name   text not null,
  source_url    text,
  confidence    text not null default 'verified',
  notes         text,
  created_at    timestamptz not null default now(),
  unique (store_id, cheese_id, observed_at, source_name)
);

create index if not exists idx_store_price_observations_store_cheese_date
  on store_price_observations (store_id, cheese_id, observed_at desc);

create index if not exists idx_store_price_observations_cheese_date
  on store_price_observations (cheese_id, observed_at desc);

alter table zip_areas enable row level security;
alter table store_price_observations enable row level security;

create policy "zip areas readable" on zip_areas for select using (true);
create policy "store price observations readable" on store_price_observations for select using (true);
