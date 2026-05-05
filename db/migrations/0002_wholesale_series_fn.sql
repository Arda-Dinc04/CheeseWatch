-- CheeseWatch v2 — wholesale series RPC for charts
-- Run after 0001_init.sql
-- Source precedence when multiple feeds share the same calendar day:
--   cme_block → cme_barrel → usda_ndpsr → unknown (anything else ranks last).

create or replace function get_wholesale_series(in_slug text, in_days int)
returns table (
  recorded_at date,
  price_usd_lb double precision,
  source text
)
language sql stable
security invoker
set search_path = public
as $$
  with Cheese as (
    select id from cheeses where cheeses.slug = in_slug limit 1
  ),
  ranked AS (
    select pw.recorded_at,
           pw.price_usd_lb::double precision AS price_usd_lb,
           pw.source::text AS src,
           row_number() over (
             partition by pw.cheese_id, pw.recorded_at
             order by
               case pw.source
                 when 'cme_block' then 1
                 when 'cme_barrel' then 2
                 when 'usda_ndpsr' then 3
                 else 4
               end,
               pw.source
           ) AS rn
    from prices_wholesale pw
    where pw.cheese_id = (select id from Cheese)
  ),
  dedup AS (
    select recorded_at, price_usd_lb, src AS source
    from ranked
    where rn = 1
  ),
  last_n AS (
    select *
    from dedup
    order by recorded_at desc
    limit greatest(1, coalesce(in_days, 90))
  )
  select recorded_at, price_usd_lb, source
  from last_n
  order by recorded_at asc;
$$;

grant execute on function get_wholesale_series(text, int) to anon;
grant execute on function get_wholesale_series(text, int) to authenticated;
grant execute on function get_wholesale_series(text, int) to service_role;

comment on function get_wholesale_series(text, int) is
  'Returns up to in_days most recent wholesale observations for a cheese slug, one row per day (CME preferred over NDPSR).';
