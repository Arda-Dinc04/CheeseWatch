-- Starter NYC ZIP/MODZCTA areas for local launch.
-- Boundaries are simplified GeoJSON polygons for UI highlighting. Replace with full MODZCTA rows
-- from NYC DOHMH/DCP before broad production coverage.

insert into zip_areas (zip, city, state, centroid_lat, centroid_lng, bbox, boundary_geojson, source) values
  (
    '10002', 'New York', 'NY', 40.7165, -73.9870,
    '[-74.0020,40.7040,-73.9740,40.7285]'::jsonb,
    '{"type":"Feature","properties":{"zip":"10002"},"geometry":{"type":"Polygon","coordinates":[[[-74.0020,40.7040],[-73.9740,40.7040],[-73.9740,40.7285],[-74.0020,40.7285],[-74.0020,40.7040]]]}}'::jsonb,
    'NYC MODZCTA simplified seed'
  ),
  (
    '10003', 'New York', 'NY', 40.7312, -73.9911,
    '[-74.0015,40.7220,-73.9790,40.7425]'::jsonb,
    '{"type":"Feature","properties":{"zip":"10003"},"geometry":{"type":"Polygon","coordinates":[[[-74.0015,40.7220],[-73.9790,40.7220],[-73.9790,40.7425],[-74.0015,40.7425],[-74.0015,40.7220]]]}}'::jsonb,
    'NYC MODZCTA simplified seed'
  ),
  (
    '10011', 'New York', 'NY', 40.7420, -74.0000,
    '[-74.0125,40.7330,-73.9870,40.7530]'::jsonb,
    '{"type":"Feature","properties":{"zip":"10011"},"geometry":{"type":"Polygon","coordinates":[[[-74.0125,40.7330],[-73.9870,40.7330],[-73.9870,40.7530],[-74.0125,40.7530],[-74.0125,40.7330]]]}}'::jsonb,
    'NYC MODZCTA simplified seed'
  ),
  (
    '10017', 'New York', 'NY', 40.7522, -73.9722,
    '[-73.9840,40.7440,-73.9635,40.7595]'::jsonb,
    '{"type":"Feature","properties":{"zip":"10017"},"geometry":{"type":"Polygon","coordinates":[[[-73.9840,40.7440],[-73.9635,40.7440],[-73.9635,40.7595],[-73.9840,40.7595],[-73.9840,40.7440]]]}}'::jsonb,
    'NYC MODZCTA simplified seed'
  ),
  (
    '11211', 'Brooklyn', 'NY', 40.7141, -73.9614,
    '[-73.9775,40.7005,-73.9360,40.7295]'::jsonb,
    '{"type":"Feature","properties":{"zip":"11211"},"geometry":{"type":"Polygon","coordinates":[[[-73.9775,40.7005],[-73.9360,40.7005],[-73.9360,40.7295],[-73.9775,40.7295],[-73.9775,40.7005]]]}}'::jsonb,
    'NYC MODZCTA simplified seed'
  )
on conflict (zip) do update set
  city = excluded.city,
  state = excluded.state,
  centroid_lat = excluded.centroid_lat,
  centroid_lng = excluded.centroid_lng,
  bbox = excluded.bbox,
  boundary_geojson = excluded.boundary_geojson,
  source = excluded.source,
  updated_at = now();
