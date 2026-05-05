// Unified read API: prefers Supabase when configured, falls back to mock data.
import { isSupabaseConfigured, supabaseServer } from "@/lib/supabase/server";
import {
  MOCK_CHEESES,
  generateRetailSeries,
  generateWholesaleSeries,
  latestWholesale,
  mockPricedStoresByZip,
  mockNearby,
  mockSubmissionsFor,
  mockZipArea,
  nationalRetail,
  zipCentroid,
} from "@/lib/mock/data";
import { zipToRegion } from "@/lib/pricing/fairness";
import { brandMetaByKey, curateStore } from "@/lib/market/brandCuration";
import type { Cheese, CheeseSlug, PricedStore, RetailPoint, Store, Submission, WholesalePoint, ZipArea } from "@/lib/types";

function mergeCheeseFromCatalog(row: {
  id: string;
  slug: string;
  display_name?: string | null;
  category?: string | null;
  emoji?: string | null;
  blurb?: string | null;
  fun_fact?: string | null;
}): Cheese {
  const mock = MOCK_CHEESES.find((m) => m.slug === row.slug);
  if (!mock) {
    return {
      id: String(row.id),
      slug: row.slug as CheeseSlug,
      display_name: row.display_name ?? row.slug,
      category: row.category ?? "other",
      emoji: row.emoji ?? "🧀",
      blurb: row.blurb ?? null,
      fun_fact: row.fun_fact ?? null,
      data_tier: "retail",
      source_label: "USDA Retail Dairy",
    };
  }
  return {
    ...mock,
    id: String(row.id),
  };
}

async function cheeseUuidBySlug(sb: Awaited<ReturnType<typeof supabaseServer>>, slug: CheeseSlug): Promise<string | null> {
  const { data } = await sb.from("cheeses").select("id").eq("slug", slug).maybeSingle();
  const id = data?.id;
  return typeof id === "string" ? id : null;
}

async function latestRetailPriceUsd(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  cheeseId: string,
  region: string,
): Promise<number | null> {
  const { data } = await sb
    .from("prices_retail")
    .select("price_usd_lb")
    .eq("cheese_id", cheeseId)
    .eq("region", region)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (data?.price_usd_lb == null) return null;
  return Number(data.price_usd_lb);
}

export type SubmissionRollup = {
  count: number;
  minUsd: number;
  maxUsd: number;
  latestUsd: number;
  reportedAtUtc: string[];
};

export async function getSubmissionRollupForStores(
  storeIds: string[],
  cheeseSlug: CheeseSlug,
): Promise<Map<string, SubmissionRollup>> {
  const out = new Map<string, SubmissionRollup>();
  if (!storeIds.length) return out;

  if (!isSupabaseConfigured()) {
    const cheeseMock = MOCK_CHEESES.find((c) => c.slug === cheeseSlug);
    if (!cheeseMock) return out;
    for (const sid of storeIds) {
      const subs = mockSubmissionsFor(sid).filter((s) => s.cheese_id === cheeseMock.id);
      if (!subs.length) continue;
      subs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const prices = subs.map((s) => Number(s.price_usd_lb));
      out.set(sid, {
        count: subs.length,
        minUsd: Math.min(...prices),
        maxUsd: Math.max(...prices),
        latestUsd: Number(subs[0].price_usd_lb),
        reportedAtUtc: subs.slice(0, 3).map((x) => x.created_at),
      });
    }
    return out;
  }

  const sb = await supabaseServer();
  const cheeseId = await cheeseUuidBySlug(sb, cheeseSlug);
  if (!cheeseId) return out;

  const { data } = await sb
    .from("submissions")
    .select("store_id, price_usd_lb, created_at")
    .in("store_id", storeIds)
    .eq("cheese_id", cheeseId)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  type Row = { store_id: string; price_usd_lb: number; created_at: string };
  const rows = (Array.isArray(data) ? data : []) as Row[];
  const byStore = new Map<string, Row[]>();
  for (const r of rows) {
    if (!byStore.has(r.store_id)) byStore.set(r.store_id, []);
    byStore.get(r.store_id)!.push(r);
  }

  for (const sid of storeIds) {
    let list = byStore.get(sid) ?? [];
    if (!list.length) continue;
    list = [...list].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const prices = list.map((x) => Number(x.price_usd_lb));
    out.set(sid, {
      count: list.length,
      minUsd: Math.min(...prices),
      maxUsd: Math.max(...prices),
      latestUsd: prices[0],
      reportedAtUtc: list.slice(0, 3).map((x) => x.created_at),
    });
  }
  return out;
}

export async function getCheeses(): Promise<Cheese[]> {
  if (!isSupabaseConfigured()) return MOCK_CHEESES;
  const sb = await supabaseServer();
  const { data } = await sb.from("cheeses").select("*").order("display_name");
  if (!data?.length) return MOCK_CHEESES;
  return data.map((row) => mergeCheeseFromCatalog(row as { id: string; slug: string }));
}

export async function getCheeseBySlug(slug: CheeseSlug): Promise<Cheese | null> {
  if (!isSupabaseConfigured()) return MOCK_CHEESES.find((c) => c.slug === slug) ?? null;
  const sb = await supabaseServer();
  const { data } = await sb.from("cheeses").select("*").eq("slug", slug).maybeSingle();
  if (!data) return null;
  return mergeCheeseFromCatalog(data as { id: string; slug: string });
}

export async function getWholesaleSeries(slug: CheeseSlug, days = 90): Promise<WholesalePoint[]> {
  if (!isSupabaseConfigured()) return generateWholesaleSeries(slug, days);
  const sb = await supabaseServer();
  const { data } = await sb.rpc("get_wholesale_series", { in_slug: slug, in_days: days });
  if (data && Array.isArray(data) && data.length) {
    return data.map((row: { recorded_at: string; price_usd_lb: number; source: string }) => ({
      recorded_at: typeof row.recorded_at === "string" ? row.recorded_at.slice(0, 10) : row.recorded_at,
      price_usd_lb: Number(row.price_usd_lb),
      source: String(row.source ?? ""),
    })) as WholesalePoint[];
  }
  return generateWholesaleSeries(slug, days);
}

export async function getRetailSeries(slug: CheeseSlug, region = "national", limit = 90): Promise<RetailPoint[]> {
  if (!isSupabaseConfigured()) return generateRetailSeries(slug, limit);
  const sb = await supabaseServer();
  const cheeseId = await cheeseUuidBySlug(sb, slug);
  if (!cheeseId) return generateRetailSeries(slug, limit);
  const { data } = await sb
    .from("prices_retail")
    .select("recorded_at, price_usd_lb, region")
    .eq("cheese_id", cheeseId)
    .eq("region", region)
    .order("recorded_at", { ascending: true })
    .limit(limit);
  if (data && data.length) return data as RetailPoint[];
  return generateRetailSeries(slug, limit);
}

export async function getLatestWholesale(slug: CheeseSlug) {
  if (!isSupabaseConfigured()) return latestWholesale(slug);
  const series = await getWholesaleSeries(slug, 90);
  if (series.length >= 2) {
    const last = series[series.length - 1];
    const prev = series[series.length - 2];
    const deltaPct =
      prev.price_usd_lb > 0 ? (last.price_usd_lb - prev.price_usd_lb) / prev.price_usd_lb : 0;
    return { last, prev, deltaPct, series };
  }
  return latestWholesale(slug);
}

export async function getNationalRetail(slug: CheeseSlug): Promise<number> {
  if (!isSupabaseConfigured()) return nationalRetail(slug);
  const sb = await supabaseServer();
  const cheeseId = await cheeseUuidBySlug(sb, slug);
  if (!cheeseId) return nationalRetail(slug);
  const v = await latestRetailPriceUsd(sb, cheeseId, "national");
  return v ?? nationalRetail(slug);
}

/** Latest USDA regional retail $/lb for zip-based region when present; otherwise null (caller may fall back national). */
export async function getRegionalRetailUsd(slug: CheeseSlug, zip: string): Promise<number | null> {
  if (!isSupabaseConfigured()) return null;
  const sb = await supabaseServer();
  const cheeseId = await cheeseUuidBySlug(sb, slug);
  if (!cheeseId) return null;
  const region = zipToRegion(zip);
  if (region === "national") return null;
  return latestRetailPriceUsd(sb, cheeseId, region);
}

export async function getNearbyStores(lat: number, lng: number, limit = 10): Promise<Store[]> {
  if (!isSupabaseConfigured()) return mockNearby(lat, lng, limit);
  const sb = await supabaseServer();
  const { data } = await sb.rpc("stores_nearby", {
    in_lat: lat,
    in_lng: lng,
    in_radius_m: 32000,
    in_limit: limit,
  });
  return ((data as Store[]) ?? []).length ? (data as Store[]) : mockNearby(lat, lng, limit);
}

function parseBbox(value: unknown): [number, number, number, number] | null {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const nums = value.map(Number);
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return nums as [number, number, number, number];
}

function normalizeZipArea(row: {
  zip: string;
  city: string;
  state: string;
  centroid_lat: number;
  centroid_lng: number;
  bbox: unknown;
  boundary_geojson: unknown;
  source: string;
  updated_at?: string | null;
}): ZipArea | null {
  const bbox = parseBbox(row.bbox);
  if (!bbox) return null;
  return {
    zip: row.zip,
    city: row.city,
    state: row.state,
    centroid_lat: Number(row.centroid_lat),
    centroid_lng: Number(row.centroid_lng),
    bbox,
    boundary_geojson: row.boundary_geojson as ZipArea["boundary_geojson"],
    source: row.source,
    updated_at: row.updated_at,
  };
}

export async function getZipArea(zip: string): Promise<ZipArea | null> {
  if (!/^\d{5}$/.test(zip)) return null;
  if (!isSupabaseConfigured()) return mockZipArea(zip);

  const sb = await supabaseServer();
  const { data } = await sb.from("zip_areas").select("*").eq("zip", zip).maybeSingle();
  if (!data) return mockZipArea(zip);
  return normalizeZipArea(data as Parameters<typeof normalizeZipArea>[0]) ?? mockZipArea(zip);
}

type ObservationRow = {
  store_id: string;
  cheese_id: string;
  price_usd_lb: number;
  observed_at: string;
  source_name: string;
  confidence: string;
};

type ChainObservationRow = {
  chain_key: string;
  cheese_id: string;
  price_usd_lb: number;
  observed_at: string;
  source_name: string;
  confidence: string;
};

function latestObservationByStore(rows: ObservationRow[]): Map<string, ObservationRow> {
  const out = new Map<string, ObservationRow>();
  for (const row of rows) {
    const current = out.get(row.store_id);
    if (!current || row.observed_at > current.observed_at) out.set(row.store_id, row);
  }
  return out;
}

function latestObservationByChain(rows: ChainObservationRow[]): Map<string, ChainObservationRow> {
  const out = new Map<string, ChainObservationRow>();
  for (const row of rows) {
    const current = out.get(row.chain_key);
    if (!current || row.observed_at > current.observed_at) out.set(row.chain_key, row);
  }
  return out;
}

function enrichStoreCuration(store: Store): Store {
  const computed = curateStore(store);
  const brandKey = store.brand_key ?? computed.brand_key;
  const chainKey = store.chain_key ?? computed.chain_key;
  return {
    ...store,
    brand_key: brandKey,
    chain_key: chainKey,
    is_cheese_relevant: store.is_cheese_relevant ?? computed.is_cheese_relevant,
    curation_status: store.curation_status ?? computed.curation_status,
    curation_reason: store.curation_reason ?? computed.curation_reason,
  };
}

function markerMetaFor(store: Store) {
  const brand = brandMetaByKey(store.brand_key);
  if (brand) {
    return {
      brandLabel: brand.name,
      markerLabel: brand.badge,
      markerBg: brand.bg,
      markerFg: brand.fg,
      scrapePolicy: brand.policy,
    };
  }

  if (store.type === "cheesemonger") {
    return { markerLabel: "CH", markerBg: "#f4b63d", markerFg: "#23180d", scrapePolicy: "verified_only" };
  }
  if (store.type === "dairy") {
    return { markerLabel: "DY", markerBg: "#e6f3ff", markerFg: "#12324a", scrapePolicy: "verified_only" };
  }
  if (store.type === "farmers_market") {
    return { markerLabel: "FM", markerBg: "#dae8a3", markerFg: "#26330f", scrapePolicy: "verified_only" };
  }
  if (store.type === "supermarket") {
    return { markerLabel: "G", markerBg: "#f8ead2", markerFg: "#3b2817", scrapePolicy: "unknown" };
  }
  return { markerLabel: "?", markerBg: "#e5e7eb", markerFg: "#374151", scrapePolicy: "unknown" };
}

export async function getPricedStoresByZip(
  zip: string,
  cheeseSlug?: CheeseSlug | null,
  opts: { includeAllImported?: boolean } = {},
): Promise<PricedStore[]> {
  if (!/^\d{5}$/.test(zip)) return [];
  if (!isSupabaseConfigured()) return mockPricedStoresByZip(zip, cheeseSlug);

  const sb = await supabaseServer();
  const storeSelect =
    "id, name, type, address, city, state, zip, lat, lng, data_source, verified_at, is_curated, external_id, borough, brand_key, chain_key, is_cheese_relevant, curation_status, curation_reason";
  let storeResult: { data: unknown; error: { message?: string } | null } = await sb
    .from("stores")
    .select(storeSelect)
    .eq("zip", zip)
    .order("name");

  if (storeResult.error) {
    storeResult = await sb
      .from("stores")
      .select("id, name, type, address, city, state, zip, lat, lng, data_source, verified_at, is_curated")
      .eq("zip", zip)
      .order("name");
  }

  const stores = (((storeResult.data as Store[]) ?? [])
    .filter((s) => s.id)
    .map(enrichStoreCuration)
    .filter((s) => opts.includeAllImported || s.is_cheese_relevant)) as Store[];
  if (!stores.length) return [];

  const cheeses = await getCheeses();
  const cheeseById = new Map(cheeses.map((c) => [c.id, c]));
  const focusedCheese = cheeseSlug ? cheeses.find((c) => c.slug === cheeseSlug) : null;
  const storeIds = stores.map((s) => s.id);

  let query = sb
    .from("store_price_observations")
    .select("store_id, cheese_id, price_usd_lb, observed_at, source_name, confidence")
    .in("store_id", storeIds)
    .order("observed_at", { ascending: false });

  if (focusedCheese) query = query.eq("cheese_id", focusedCheese.id);

  const { data: observationData } = await query;
  const observations = ((observationData as ObservationRow[]) ?? []).map((row) => ({
    ...row,
    price_usd_lb: Number(row.price_usd_lb),
  }));
  const latestByStore = latestObservationByStore(observations);

  let submissionRollups: Map<string, SubmissionRollup> = new Map();
  if (focusedCheese) {
    const storesMissingCurated = storeIds.filter((id) => !latestByStore.has(id));
    submissionRollups = await getSubmissionRollupForStores(storesMissingCurated, focusedCheese.slug);
  }

  let latestChainByKey: Map<string, ChainObservationRow> = new Map();
  const chainKeys = [...new Set(stores.map((s) => s.chain_key).filter((key): key is string => Boolean(key)))];
  if (focusedCheese && chainKeys.length) {
    const { data: chainData } = await sb
      .from("chain_price_observations")
      .select("chain_key, cheese_id, price_usd_lb, observed_at, source_name, confidence")
      .in("chain_key", chainKeys)
      .eq("cheese_id", focusedCheese.id)
      .order("observed_at", { ascending: false });
    const chainRows = ((chainData as ChainObservationRow[]) ?? []).map((row) => ({
      ...row,
      price_usd_lb: Number(row.price_usd_lb),
    }));
    latestChainByKey = latestObservationByChain(chainRows);
  }

  return stores.flatMap((store): PricedStore[] => {
      const marker = markerMetaFor(store);
      const observed = latestByStore.get(store.id);
      if (observed) {
        const cheese = cheeseById.get(observed.cheese_id);
        return [{
          ...store,
          ...marker,
          latestPrice: observed.price_usd_lb,
          cheeseLabel: cheese?.display_name,
          cheeseSlugFocused: focusedCheese?.slug ?? cheese?.slug,
          observedAt: observed.observed_at,
          priceSource: observed.source_name,
          priceConfidence: observed.confidence,
          priceKind: "verified",
        }];
      }

      const fallback = focusedCheese ? submissionRollups.get(store.id) : undefined;
      if (fallback && focusedCheese) {
        return [{
          ...store,
          ...marker,
          latestPrice: fallback.latestUsd,
          cheeseLabel: focusedCheese.display_name,
          cheeseSlugFocused: focusedCheese.slug,
          submissionCount: fallback.count,
          priceMinUsd: fallback.count > 1 ? fallback.minUsd : undefined,
          priceMaxUsd: fallback.count > 1 ? fallback.maxUsd : undefined,
          observedAt: fallback.reportedAtUtc[0],
          priceSource: "community submission",
          priceConfidence: "community",
          priceKind: "community",
        }];
      }

      const chainEstimate = store.chain_key ? latestChainByKey.get(store.chain_key) : undefined;
      if (chainEstimate && focusedCheese) {
        return [{
          ...store,
          ...marker,
          latestPrice: chainEstimate.price_usd_lb,
          cheeseLabel: focusedCheese.display_name,
          cheeseSlugFocused: focusedCheese.slug,
          observedAt: chainEstimate.observed_at,
          priceSource: chainEstimate.source_name,
          priceConfidence: "estimated",
          priceKind: "estimated",
        }];
      }

      return [{
        ...store,
        ...marker,
        cheeseLabel: focusedCheese?.display_name,
        cheeseSlugFocused: focusedCheese?.slug,
        priceKind: "unknown",
      }];
    });
}

export async function getSubmissionsForStore(storeId: string): Promise<Submission[]> {
  if (!isSupabaseConfigured()) return mockSubmissionsFor(storeId);
  const sb = await supabaseServer();
  const { data } = await sb
    .from("submissions")
    .select("*")
    .eq("store_id", storeId)
    .eq("status", "published")
    .order("created_at", { ascending: false });
  return (data as Submission[]) ?? [];
}

export { zipCentroid };
