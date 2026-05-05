-- CheeseWatch v4 — source identifiers for citywide store imports

alter table stores
  add column if not exists external_id text,
  add column if not exists borough text;

create unique index if not exists idx_stores_data_source_external_id
  on stores (data_source, external_id);

create index if not exists idx_stores_borough_zip
  on stores (borough, zip);
