// Pull cheese-related stores from OpenStreetMap Overpass API for a list of metros.
// Rate-limited; weekly cron is fine.

import { supabaseAdmin } from "@/lib/supabase/admin";

/** NYC chunked for density (Overpass caps per query). */
const NYC_AREAS = [
  { name: "NYC_Manhattan", south: 40.698, west: -74.02, north: 40.88, east: -73.92, outCap: 600 },
  { name: "NYC_Brooklyn", south: 40.57, west: -74.05, north: 40.74, east: -73.82, outCap: 600 },
  { name: "NYC_Queens", south: 40.65, west: -73.98, north: 40.8, east: -73.7, outCap: 600 },
  { name: "NYC_Bronx", south: 40.79, west: -73.95, north: 40.92, east: -73.75, outCap: 400 },
  { name: "NYC_Richmond", south: 40.49, west: -74.26, north: 40.65, east: -74.05, outCap: 400 },
];

const OTHER_METROS = [
  { name: "Boston", south: 42.2, west: -71.2, north: 42.45, east: -70.95, outCap: 300 },
  { name: "SF", south: 37.65, west: -122.55, north: 37.83, east: -122.35, outCap: 300 },
  { name: "Chicago", south: 41.65, west: -87.95, north: 42.05, east: -87.5, outCap: 300 },
  { name: "LA", south: 33.85, west: -118.55, north: 34.2, east: -118.15, outCap: 300 },
];

const QUERY_TEMPLATE = (s: number, w: number, n: number, e: number, outCap: number) => `
[out:json][timeout:55];
(
  node["shop"="cheese"](${s},${w},${n},${e});
  node["shop"="dairy"](${s},${w},${n},${e});
  node["shop"="supermarket"](${s},${w},${n},${e});
  node["amenity"="marketplace"](${s},${w},${n},${e});
);
out ${outCap};
`;

type OsmNode = {
  type: "node";
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
};

function classify(tags: Record<string, string> = {}): string {
  if (tags.shop === "cheese") return "cheesemonger";
  if (tags.shop === "dairy") return "dairy";
  if (tags.shop === "supermarket") return "supermarket";
  if (tags.amenity === "marketplace") return "farmers_market";
  return "other";
}

type Area = { name: string; south: number; west: number; north: number; east: number; outCap: number };

function cityFallback(area: Area) {
  if (area.name.startsWith("NYC_")) return "New York";
  return area.name;
}

async function ingestArea(area: Area, sb: ReturnType<typeof supabaseAdmin>): Promise<number> {
  const q = QUERY_TEMPLATE(area.south, area.west, area.north, area.east, area.outCap);
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(q)}`,
  });
  if (!res.ok) return 0;

  const json = (await res.json()) as { elements: OsmNode[] };
  const rows = json.elements
    .filter((node) => node.tags?.name)
    .map((node) => ({
      osm_id: node.id,
      name: node.tags!.name!,
      type: classify(node.tags!),
      address:
        [node.tags?.["addr:housenumber"], node.tags?.["addr:street"]].filter(Boolean).join(" ") || null,
      city: node.tags?.["addr:city"] ?? cityFallback(area),
      state: node.tags?.["addr:state"] ?? null,
      zip: node.tags?.["addr:postcode"] ?? null,
      lat: node.lat,
      lng: node.lon,
    }));

  if (rows.length === 0) return 0;

  const { error } = await sb.from("stores").upsert(rows, { onConflict: "osm_id" });
  if (error) throw error;
  return rows.length;
}

export async function ingestOsmStores(): Promise<{ inserted: number }> {
  const sb = supabaseAdmin();
  let total = 0;

  for (const area of NYC_AREAS) {
    total += await ingestArea(area, sb);
    await new Promise((r) => setTimeout(r, 1700));
  }

  for (const metro of OTHER_METROS) {
    total += await ingestArea(metro, sb);
    await new Promise((r) => setTimeout(r, 1700));
  }

  return { inserted: total };
}
