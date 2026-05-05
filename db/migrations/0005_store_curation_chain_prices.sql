-- CheeseWatch v5 — curated cheese-capable store map and chain-level estimates

alter table stores
  add column if not exists brand_key text,
  add column if not exists chain_key text,
  add column if not exists is_cheese_relevant boolean not null default false,
  add column if not exists curation_status text not null default 'hidden',
  add column if not exists curation_reason text;

create index if not exists idx_stores_zip_cheese_relevant
  on stores (zip, is_cheese_relevant);

create index if not exists idx_stores_chain_key_zip
  on stores (chain_key, zip);

create table if not exists chain_price_observations (
  id            uuid primary key default gen_random_uuid(),
  chain_key     text not null,
  cheese_id     uuid not null references cheeses(id) on delete cascade,
  price_usd_lb  numeric(8,4) not null check (price_usd_lb > 0 and price_usd_lb < 1000),
  unit_label    text not null default '$/lb',
  observed_at   date not null,
  source_name   text not null,
  source_url    text,
  confidence    text not null default 'estimated',
  notes         text,
  created_at    timestamptz not null default now(),
  unique (chain_key, cheese_id, observed_at, source_name)
);

create index if not exists idx_chain_price_observations_chain_cheese_date
  on chain_price_observations (chain_key, cheese_id, observed_at desc);

alter table chain_price_observations enable row level security;

create policy "chain price observations readable" on chain_price_observations
  for select using (true);
