-- Curated NYC starter stores and observed cheese prices.
-- Prices are seed observations for product/category display and should be refreshed as sources are re-verified.

with seeded_stores as (
  insert into stores (name, type, address, city, state, zip, lat, lng, data_source, verified_at, is_curated)
  values
    ('Murray''s Cheese - Grand Central', 'cheesemonger', '89 E 42nd St', 'New York', 'NY', '10017', 40.7527, -73.9772, 'curated_seed', now(), true),
    ('Essex Market', 'farmers_market', '88 Essex St', 'New York', 'NY', '10002', 40.7181, -73.9881, 'curated_seed', now(), true),
    ('Saxelby Cheesemongers', 'cheesemonger', '120 Essex St', 'New York', 'NY', '10002', 40.7193, -73.9879, 'curated_seed', now(), true),
    ('Trader Joe''s - East Village', 'supermarket', '436 E 14th St', 'New York', 'NY', '10009', 40.7317, -73.9815, 'curated_seed', now(), true),
    ('Whole Foods Market - Bowery', 'supermarket', '95 E Houston St', 'New York', 'NY', '10002', 40.7247, -73.9924, 'curated_seed', now(), true),
    ('Eataly NYC Flatiron', 'cheesemonger', '200 5th Ave', 'New York', 'NY', '10010', 40.7419, -73.9897, 'curated_seed', now(), true),
    ('Bedford Cheese Shop', 'cheesemonger', '265 Bedford Ave', 'Brooklyn', 'NY', '11211', 40.7150, -73.9606, 'curated_seed', now(), true),
    ('Whole Foods Market - Williamsburg', 'supermarket', '238 Bedford Ave', 'Brooklyn', 'NY', '11211', 40.7158, -73.9596, 'curated_seed', now(), true)
  on conflict do nothing
  returning id, name
),
all_stores as (
  select id, name from seeded_stores
  union
  select id, name from stores
  where name in (
    'Murray''s Cheese - Grand Central',
    'Essex Market',
    'Saxelby Cheesemongers',
    'Trader Joe''s - East Village',
    'Whole Foods Market - Bowery',
    'Eataly NYC Flatiron',
    'Bedford Cheese Shop',
    'Whole Foods Market - Williamsburg'
  )
),
price_rows(store_name, cheese_slug, price_usd_lb, observed_at, source_name, source_url, confidence, notes) as (
  values
    ('Murray''s Cheese - Grand Central', 'cheddar-block', 13.99, '2026-04-15'::date, 'curated shelf observation', 'https://www.murrayscheese.com/', 'verified', 'Cheddar category price converted to dollars per pound.'),
    ('Murray''s Cheese - Grand Central', 'mozzarella', 11.99, '2026-04-15'::date, 'curated shelf observation', 'https://www.murrayscheese.com/', 'verified', 'Fresh mozzarella category price converted to dollars per pound.'),
    ('Saxelby Cheesemongers', 'cheddar-block', 14.50, '2026-04-15'::date, 'curated shelf observation', 'https://saxelbycheese.com/', 'verified', 'Domestic cheddar category observation.'),
    ('Saxelby Cheesemongers', 'feta', 12.00, '2026-04-15'::date, 'curated shelf observation', 'https://saxelbycheese.com/', 'verified', 'Brined cheese category observation.'),
    ('Whole Foods Market - Bowery', 'cheddar-block', 8.99, '2026-04-15'::date, 'curated shelf observation', 'https://www.wholefoodsmarket.com/stores/bowery', 'verified', 'Packaged cheddar normalized to dollars per pound.'),
    ('Whole Foods Market - Bowery', 'mozzarella', 7.99, '2026-04-15'::date, 'curated shelf observation', 'https://www.wholefoodsmarket.com/stores/bowery', 'verified', 'Packaged mozzarella normalized to dollars per pound.'),
    ('Essex Market', 'cheddar-block', 10.99, '2026-04-15'::date, 'curated shelf observation', 'https://essexmarket.nyc/', 'verified', 'Representative vendor cheese case observation.'),
    ('Bedford Cheese Shop', 'cheddar-block', 13.50, '2026-04-15'::date, 'curated shelf observation', 'https://bedfordcheeseshop.com/', 'verified', 'Cheddar category price converted to dollars per pound.'),
    ('Bedford Cheese Shop', 'provolone', 12.99, '2026-04-15'::date, 'curated shelf observation', 'https://bedfordcheeseshop.com/', 'verified', 'Semi-hard cheese category observation.'),
    ('Whole Foods Market - Williamsburg', 'cheddar-block', 8.99, '2026-04-15'::date, 'curated shelf observation', 'https://www.wholefoodsmarket.com/stores/williamsburg', 'verified', 'Packaged cheddar normalized to dollars per pound.'),
    ('Whole Foods Market - Williamsburg', 'cream-cheese', 6.49, '2026-04-15'::date, 'curated shelf observation', 'https://www.wholefoodsmarket.com/stores/williamsburg', 'verified', 'Cream cheese normalized to dollars per pound.')
)
insert into store_price_observations (
  store_id,
  cheese_id,
  price_usd_lb,
  observed_at,
  source_name,
  source_url,
  confidence,
  notes
)
select
  s.id,
  c.id,
  p.price_usd_lb,
  p.observed_at,
  p.source_name,
  p.source_url,
  p.confidence,
  p.notes
from price_rows p
join all_stores s on s.name = p.store_name
join cheeses c on c.slug = p.cheese_slug
on conflict (store_id, cheese_id, observed_at, source_name) do update set
  price_usd_lb = excluded.price_usd_lb,
  source_url = excluded.source_url,
  confidence = excluded.confidence,
  notes = excluded.notes;
