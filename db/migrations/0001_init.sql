-- CheeseWatch initial schema
-- Run in Supabase SQL editor (or via supabase db push)

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ============ cheeses ============
create table if not exists cheeses (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  display_name text not null,
  category    text not null,            -- hard|soft|semi-soft|blue|fresh
  emoji       text not null default '🧀',
  blurb       text,
  fun_fact    text,
  created_at  timestamptz not null default now()
);

-- ============ wholesale prices (CME spot, USDA NDPSR) ============
create table if not exists prices_wholesale (
  id            uuid primary key default gen_random_uuid(),
  cheese_id     uuid not null references cheeses(id) on delete cascade,
  source        text not null,            -- 'cme_block' | 'cme_barrel' | 'usda_ndpsr'
  price_usd_lb  numeric(8,4) not null,
  recorded_at   date not null,
  created_at    timestamptz not null default now(),
  unique (cheese_id, source, recorded_at)
);
create index if not exists idx_prices_wholesale_cheese_date
  on prices_wholesale (cheese_id, recorded_at desc);

-- ============ retail prices (USDA bi-weekly retail report) ============
create table if not exists prices_retail (
  id            uuid primary key default gen_random_uuid(),
  cheese_id     uuid not null references cheeses(id) on delete cascade,
  region        text not null,            -- 'national' | 'northeast' | 'midwest' | 'south' | 'west'
  price_usd_lb  numeric(8,4) not null,
  recorded_at   date not null,
  source        text not null default 'usda_retail',
  created_at    timestamptz not null default now(),
  unique (cheese_id, region, recorded_at)
);
create index if not exists idx_prices_retail_cheese_region_date
  on prices_retail (cheese_id, region, recorded_at desc);

-- ============ stores ============
create table if not exists stores (
  id          uuid primary key default gen_random_uuid(),
  osm_id      bigint unique,
  name        text not null,
  type        text not null,            -- 'cheesemonger'|'supermarket'|'farmers_market'|'dairy'|'other'
  address     text,
  city        text,
  state       text,
  zip         text,
  lat         double precision not null,
  lng         double precision not null,
  geom        geography(point, 4326) generated always as (st_setsrid(st_makepoint(lng, lat), 4326)::geography) stored,
  hours       jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists idx_stores_geom on stores using gist (geom);
create index if not exists idx_stores_zip on stores (zip);

-- ============ submissions ============
create table if not exists submissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  store_id      uuid not null references stores(id) on delete cascade,
  cheese_id     uuid not null references cheeses(id) on delete cascade,
  price_usd_lb  numeric(8,4) not null check (price_usd_lb > 0 and price_usd_lb < 1000),
  photo_url     text,
  notes         text,
  status        text not null default 'published',  -- 'published'|'flagged'|'hidden'
  created_at    timestamptz not null default now()
);
create index if not exists idx_submissions_store_cheese_date
  on submissions (store_id, cheese_id, created_at desc);

-- ============ RLS ============
alter table cheeses enable row level security;
alter table prices_wholesale enable row level security;
alter table prices_retail enable row level security;
alter table stores enable row level security;
alter table submissions enable row level security;

-- Read-everything policies for the public-facing tables
create policy "cheeses readable" on cheeses for select using (true);
create policy "wholesale readable" on prices_wholesale for select using (true);
create policy "retail readable" on prices_retail for select using (true);
create policy "stores readable" on stores for select using (true);
create policy "submissions readable" on submissions
  for select using (status = 'published');

-- Authenticated users can create submissions for themselves
create policy "submissions insert by auth user" on submissions
  for insert with check (auth.uid() = user_id);

-- Users can update or delete their own submissions
create policy "submissions self update" on submissions
  for update using (auth.uid() = user_id);
create policy "submissions self delete" on submissions
  for delete using (auth.uid() = user_id);

-- ============ helper: nearby stores ============
create or replace function stores_nearby (
  in_lat double precision,
  in_lng double precision,
  in_radius_m integer default 16000,
  in_limit integer default 25
) returns table (
  id uuid,
  name text,
  type text,
  address text,
  city text,
  state text,
  zip text,
  lat double precision,
  lng double precision,
  distance_m double precision
) language sql stable as $$
  select s.id, s.name, s.type, s.address, s.city, s.state, s.zip, s.lat, s.lng,
         st_distance(s.geom, st_setsrid(st_makepoint(in_lng, in_lat), 4326)::geography) as distance_m
  from stores s
  where st_dwithin(s.geom, st_setsrid(st_makepoint(in_lng, in_lat), 4326)::geography, in_radius_m)
  order by distance_m asc
  limit in_limit;
$$;

-- ============ helper: latest submission per (store, cheese) ============
create or replace view latest_submissions
with (security_invoker = true) as
select distinct on (store_id, cheese_id)
  store_id, cheese_id, price_usd_lb, photo_url, created_at
from submissions
where status = 'published'
order by store_id, cheese_id, created_at desc;
