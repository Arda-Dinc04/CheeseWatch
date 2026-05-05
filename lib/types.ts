export type CheeseSlug =
  // Tier 1 — wholesale + retail
  | "cheddar-block"
  | "cheddar-barrel"
  | "process-american"
  | "mozzarella"
  | "swiss"
  | "monterey-jack"
  | "muenster"
  | "provolone"
  // Tier 2 — retail only (USDA Retail Dairy)
  | "sharp-cheddar"
  | "american-singles"
  | "string-mozzarella"
  | "grated-parmesan"
  | "cottage-cheese"
  | "cream-cheese"
  | "ricotta"
  | "feta";

/** Which feed drives the headline price for this cheese. */
export type DataTier = "wholesale" | "retail";

export type Cheese = {
  id: string;
  slug: CheeseSlug;
  display_name: string;
  category: string;
  emoji: string;
  blurb?: string | null;
  fun_fact?: string | null;
  data_tier: DataTier;
  /** Source label shown in the UI, e.g. "CME daily spot" or "USDA Retail Dairy". */
  source_label: string;
};

export type PricePoint = {
  recorded_at: string; // ISO date
  price_usd_lb: number;
};

export type WholesalePoint = PricePoint & { source: string };
export type RetailPoint = PricePoint & { region: string };

export type ZipBoundaryFeature = {
  type: "Feature";
  properties?: Record<string, unknown> | null;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
};

export type Store = {
  id: string;
  name: string;
  type: "cheesemonger" | "supermarket" | "farmers_market" | "dairy" | "other";
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  lat: number;
  lng: number;
  distance_m?: number;
  data_source?: string | null;
  verified_at?: string | null;
  is_curated?: boolean | null;
  external_id?: string | null;
  borough?: string | null;
  brand_key?: string | null;
  chain_key?: string | null;
  is_cheese_relevant?: boolean | null;
  curation_status?: "approved" | "hidden" | "review" | string | null;
  curation_reason?: string | null;
};

export type ZipArea = {
  zip: string;
  city: string;
  state: string;
  centroid_lat: number;
  centroid_lng: number;
  bbox: [number, number, number, number];
  boundary_geojson: ZipBoundaryFeature;
  source: string;
  updated_at?: string | null;
};

export type PricedStore = Store & {
  latestPrice?: number;
  cheeseLabel?: string;
  cheeseSlugFocused?: string;
  submissionCount?: number;
  priceMinUsd?: number;
  priceMaxUsd?: number;
  observedAt?: string;
  priceSource?: string;
  priceConfidence?: "verified" | "estimated" | "community" | string;
  priceKind?: "verified" | "estimated" | "community" | "unknown";
  brandLabel?: string;
  markerLabel?: string;
  markerBg?: string;
  markerFg?: string;
  scrapePolicy?: string;
};

export type Submission = {
  id: string;
  store_id: string;
  cheese_id: string;
  price_usd_lb: number;
  photo_url?: string | null;
  notes?: string | null;
  created_at: string;
};

export type Fairness = "great" | "fair" | "overpriced";

export type StoreFairness = {
  store: Store;
  cheese: Cheese;
  storePrice: number | null;
  benchmark: number;
  delta: number; // (storePrice - benchmark) / benchmark
  fairness: Fairness;
  source: "submission" | "estimate";
};
