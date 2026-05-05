import { supabaseAdmin } from "@/lib/supabase/admin";
import { curateStore } from "@/lib/market/brandCuration";

const MODZCTA_URL =
  "https://raw.githubusercontent.com/nycehs/NYC_geography/master/MODZCTA_2010_WGS1984.geo.json";

const NY_RETAIL_FOOD_STORES_URL = "https://data.ny.gov/resource/9a8c-vfzj.json";

const NYC_COUNTIES = ["NEW YORK", "KINGS", "QUEENS", "BRONX", "RICHMOND"] as const;

const COUNTY_TO_BOROUGH: Record<(typeof NYC_COUNTIES)[number], string> = {
  "NEW YORK": "Manhattan",
  KINGS: "Brooklyn",
  QUEENS: "Queens",
  BRONX: "Bronx",
  RICHMOND: "Staten Island",
};

type ModzctaFeature = {
  type: "Feature";
  properties?: { MODZCTA?: string; label?: string };
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
};

type RetailFoodStoreRow = {
  county?: string;
  license_number?: string;
  operation_type?: string;
  entity_name?: string;
  dba_name?: string;
  street_number?: string;
  street_name?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  georeference?: {
    type: "Point";
    coordinates: [number, number];
  };
};

function walkPositions(
  coordinates: number[][][] | number[][][][],
  visit: (lng: number, lat: number) => void,
) {
  const first = coordinates[0]?.[0]?.[0];
  if (typeof first === "number") {
    for (const ring of coordinates as number[][][]) {
      for (const [lng, lat] of ring) visit(lng, lat);
    }
    return;
  }

  for (const polygon of coordinates as number[][][][]) {
    for (const ring of polygon) {
      for (const [lng, lat] of ring) visit(lng, lat);
    }
  }
}

function bboxFor(feature: ModzctaFeature): [number, number, number, number] {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  walkPositions(feature.geometry.coordinates, (lng, lat) => {
    west = Math.min(west, lng);
    south = Math.min(south, lat);
    east = Math.max(east, lng);
    north = Math.max(north, lat);
  });

  return [west, south, east, north];
}

function centroidFromBbox([west, south, east, north]: [number, number, number, number]) {
  return {
    lat: Number(((south + north) / 2).toFixed(6)),
    lng: Number(((west + east) / 2).toFixed(6)),
  };
}

function primaryZip(feature: ModzctaFeature) {
  const raw = feature.properties?.MODZCTA ?? feature.properties?.label?.slice(0, 5);
  return raw && /^\d{5}$/.test(raw) ? raw : null;
}

export async function ingestNycZipAreas(): Promise<{ upserted: number }> {
  const res = await fetch(MODZCTA_URL);
  if (!res.ok) throw new Error(`Failed to fetch NYC MODZCTA GeoJSON: ${res.status}`);

  const geojson = (await res.json()) as { features?: ModzctaFeature[] };
  const rows = (geojson.features ?? [])
    .map((feature) => {
      const zip = primaryZip(feature);
      if (!zip) return null;
      const bbox = bboxFor(feature);
      const centroid = centroidFromBbox(bbox);
      return {
        zip,
        city: "New York",
        state: "NY",
        centroid_lat: centroid.lat,
        centroid_lng: centroid.lng,
        bbox,
        boundary_geojson: feature,
        source: "NYC Environmental Health MODZCTA_2010_WGS1984.geo.json",
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const sb = supabaseAdmin();
  const { error } = await sb.from("zip_areas").upsert(rows, { onConflict: "zip" });
  if (error) throw error;
  return { upserted: rows.length };
}

function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase())
    .replace(/\bNyc\b/g, "NYC");
}

function storeName(row: RetailFoodStoreRow) {
  return titleCase((row.dba_name || row.entity_name || "Unknown Market").trim());
}

function address(row: RetailFoodStoreRow) {
  const street = [row.street_number, row.street_name].filter(Boolean).join(" ").trim();
  return street ? titleCase(street) : null;
}

function classifyStore(row: RetailFoodStoreRow): "cheesemonger" | "supermarket" | "farmers_market" | "dairy" | "other" {
  const name = `${row.dba_name ?? ""} ${row.entity_name ?? ""}`.toLowerCase();
  if (/\bcheese|fromagerie|murray'?s|saxelby|eataly\b/.test(name)) return "cheesemonger";
  if (/\bdairy|creamery\b/.test(name)) return "dairy";
  if (/\bfarmers?\s+market|greenmarket\b/.test(name)) return "farmers_market";
  if (
    /\b(supermarket|market|grocery|food|foods|whole foods|trader joe|wegmans|key food|ctown|c-town|foodtown|shop fair|fine fare|associated|met food|pioneer|gristedes|dagostino|d'agostino|food emporium|stop & shop|hmart|h mart|netcost|western beef|fairway|zabar)\b/.test(
      name,
    )
  ) {
    return "supermarket";
  }
  return "other";
}

async function fetchRetailFoodStorePage(offset: number, limit: number) {
  const counties = NYC_COUNTIES.map((county) => `'${county}'`).join(",");
  const url = new URL(NY_RETAIL_FOOD_STORES_URL);
  url.searchParams.set("$limit", String(limit));
  url.searchParams.set("$offset", String(offset));
  url.searchParams.set(
    "$select",
    "county,license_number,operation_type,entity_name,dba_name,street_number,street_name,city,state,zip_code,georeference",
  );
  url.searchParams.set(
    "$where",
    `county in(${counties}) AND operation_type = 'Store' AND georeference IS NOT NULL`,
  );
  url.searchParams.set("$order", "license_number");

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch NY retail food stores: ${res.status}`);
  return (await res.json()) as RetailFoodStoreRow[];
}

export async function ingestNycRetailFoodStores(): Promise<{ upserted: number }> {
  const sb = supabaseAdmin();
  const pageSize = 50000;
  let offset = 0;
  let total = 0;

  for (;;) {
    const page = await fetchRetailFoodStorePage(offset, pageSize);
    if (!page.length) break;

    const rows = page
      .map((row) => {
        const county = row.county?.toUpperCase() as (typeof NYC_COUNTIES)[number] | undefined;
        const coords = row.georeference?.coordinates;
        if (!county || !NYC_COUNTIES.includes(county) || !row.license_number || !coords) return null;
        const [lng, lat] = coords.map(Number);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const type = classifyStore(row);
        const curation = curateStore({
          name: storeName(row),
          type,
          is_curated: false,
        });
        return {
          external_id: row.license_number,
          name: storeName(row),
          type,
          address: address(row),
          city: row.city ? titleCase(row.city) : "New York",
          state: row.state ?? "NY",
          zip: row.zip_code?.slice(0, 5) ?? null,
          borough: COUNTY_TO_BOROUGH[county],
          lat,
          lng,
          data_source: "ny_agm_retail_food_stores",
          verified_at: new Date().toISOString(),
          is_curated: false,
          ...curation,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));

    if (rows.length) {
      const { error } = await sb.from("stores").upsert(rows, {
        onConflict: "data_source,external_id",
      });
      if (error) throw error;
      total += rows.length;
    }

    if (page.length < pageSize) break;
    offset += pageSize;
  }

  return { upserted: total };
}

export async function ingestNycReferenceData() {
  const [zipAreas, stores] = await Promise.all([ingestNycZipAreas(), ingestNycRetailFoodStores()]);
  return { zipAreas, stores };
}
