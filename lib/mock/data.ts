import type {
  Cheese,
  CheeseSlug,
  PricedStore,
  RetailPoint,
  Store,
  Submission,
  WholesalePoint,
  ZipArea,
} from "@/lib/types";

// ---------- cheeses ----------
// Only cheeses with consistent public price feeds. Tier 1 = wholesale + retail,
// Tier 2 = USDA Retail Dairy only.
export const MOCK_CHEESES: Cheese[] = [
  // Tier 1 — wholesale + retail
  { id: "c1",  slug: "cheddar-block",     display_name: "Cheddar (Block)",  category: "hard",    emoji: "🧱",
    blurb: "The CME-traded benchmark. The S&P 500 of cheese.",
    fun_fact: "CME 40-pound blocks have set the U.S. wholesale cheese price since 1997.",
    data_tier: "wholesale", source_label: "CME daily spot · USDA NDPSR" },
  { id: "c2",  slug: "cheddar-barrel",    display_name: "Cheddar (Barrel)", category: "hard",    emoji: "🛢️",
    blurb: "The processed-cheese workhorse. 500-lb drums.",
    fun_fact: "Barrels feed the shredded and processed-cheese plants.",
    data_tier: "wholesale", source_label: "CME daily spot · USDA NDPSR" },
  { id: "c3",  slug: "process-american",  display_name: "Process American", category: "process", emoji: "🟧",
    blurb: "5-lb loaf, the diner-grilled-cheese standard.",
    fun_fact: "James L. Kraft patented processed cheese in 1916.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },
  { id: "c4",  slug: "mozzarella",        display_name: "Mozzarella",       category: "fresh",   emoji: "🍕",
    blurb: "Pizza's structural beam. Low-moisture, part-skim.",
    fun_fact: "About a third of all U.S. cheese demand is mozzarella.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },
  { id: "c5",  slug: "swiss",             display_name: "Swiss",            category: "hard",    emoji: "🕳️",
    blurb: "The eyes (holes) come from CO₂ from Propionibacterium.",
    fun_fact: "Smaller eyes are now the standard — they jam slicers less.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },
  { id: "c6",  slug: "monterey-jack",     display_name: "Monterey Jack",    category: "semi-soft", emoji: "🟨",
    blurb: "Mild, creamy, melts beautifully.",
    fun_fact: "Named for David Jacks, who commercialized it in 1880s Monterey.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },
  { id: "c7",  slug: "muenster",          display_name: "Muenster",         category: "semi-soft", emoji: "🟠",
    blurb: "American Muenster — orange paprika rind, mild middle.",
    fun_fact: "Despite the name, basically unrelated to French Munster.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },
  { id: "c8",  slug: "provolone",         display_name: "Provolone",        category: "semi-hard", emoji: "🧶",
    blurb: "Stretched-curd Italian cousin of mozzarella, but aged.",
    fun_fact: "Hung in pear-shaped balls to ripen — that's why deli wedges are oddly shaped.",
    data_tier: "wholesale", source_label: "USDA NDPSR weekly" },

  // Tier 2 — retail-only
  { id: "c9",  slug: "sharp-cheddar",     display_name: "Sharp Cheddar",    category: "hard",    emoji: "🧀",
    blurb: "Aged longer than mild — sharper bite, higher retail price.",
    fun_fact: "Sharpness is mostly tyrosine and free amino acids developing with age.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c10", slug: "american-singles",  display_name: "American Singles", category: "process", emoji: "🟦",
    blurb: "Plastic-wrapped icon of the lunchbox.",
    fun_fact: "By law, \"cheese product\" can have under 51% real cheese.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c11", slug: "string-mozzarella", display_name: "String Mozzarella", category: "fresh", emoji: "🧵",
    blurb: "Stretched, twisted, individually wrapped.",
    fun_fact: "Real string cheese peels because the curds align during stretching.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c12", slug: "grated-parmesan",   display_name: "Grated Parmesan",  category: "hard",    emoji: "🧂",
    blurb: "The shaker-can kind. Domestic, not Parmigiano-Reggiano.",
    fun_fact: "FDA found some \"100% Parmesan\" canisters were up to 8% cellulose.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c13", slug: "cottage-cheese",    display_name: "Cottage Cheese",   category: "fresh",   emoji: "🥣",
    blurb: "High-protein curd-and-whey. Quietly back in fashion.",
    fun_fact: "U.S. cottage cheese sales jumped ~20% in 2023 thanks to TikTok.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c14", slug: "cream-cheese",      display_name: "Cream Cheese",     category: "fresh",   emoji: "🥯",
    blurb: "Bagel-shop required. Philadelphia is the category leader.",
    fun_fact: "Invented in 1872 in upstate New York — not Philadelphia.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c15", slug: "ricotta",           display_name: "Ricotta",          category: "fresh",   emoji: "🥄",
    blurb: "Made from whey leftover from other cheeses. \"Ricotta\" = recooked.",
    fun_fact: "Technically a whey cheese, not a curd cheese.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
  { id: "c16", slug: "feta",              display_name: "Feta",             category: "brined",  emoji: "🇬🇷",
    blurb: "Brined and crumbly. Greek PDO since 2002, but US tracks domestic feta.",
    fun_fact: "Real Greek feta must be at least 70% sheep's milk.",
    data_tier: "retail", source_label: "USDA Retail Dairy" },
];

// Baseline wholesale prices ($/lb) — synthetic but in the right ballpark for mock series.
// For Tier 2 (retail-only) cheeses we still generate a synthetic wholesale curve to drive
// the chart shape; real ingest will only fill `prices_retail`.
const baseWholesale: Record<CheeseSlug, number> = {
  "cheddar-block":      1.85,
  "cheddar-barrel":     1.78,
  "process-american":   1.92,
  "mozzarella":         1.92,
  "swiss":              2.65,
  "monterey-jack":      2.05,
  "muenster":           2.10,
  "provolone":          2.20,
  "sharp-cheddar":      2.40,
  "american-singles":   2.30,
  "string-mozzarella":  2.50,
  "grated-parmesan":    4.20,
  "cottage-cheese":     1.45,
  "cream-cheese":       2.00,
  "ricotta":            1.70,
  "feta":               3.40,
};

const retailMarkup: Record<CheeseSlug, number> = {
  "cheddar-block":      3.1,
  "cheddar-barrel":     2.8,
  "process-american":   2.7,
  "mozzarella":         2.7,
  "swiss":              2.9,
  "monterey-jack":      2.8,
  "muenster":           2.8,
  "provolone":          2.9,
  "sharp-cheddar":      3.2,
  "american-singles":   2.6,
  "string-mozzarella":  2.5,
  "grated-parmesan":    2.4,
  "cottage-cheese":     2.0,
  "cream-cheese":       2.2,
  "ricotta":            2.4,
  "feta":               2.5,
};

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateWholesaleSeries(slug: CheeseSlug, days = 90): WholesalePoint[] {
  const base = baseWholesale[slug] ?? 2.0;
  const rng = seededRandom(slug.length * 1337 + base * 100);
  const out: WholesalePoint[] = [];
  let price = base;
  const today = new Date();
  for (let i = days; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    d.setUTCHours(0, 0, 0, 0);
    const drift = (base - price) * 0.05;
    const shock = (rng() - 0.5) * base * 0.04;
    price = Math.max(0.5, price + drift + shock);
    out.push({
      recorded_at: d.toISOString().slice(0, 10),
      price_usd_lb: Number(price.toFixed(4)),
      source: slug.startsWith("cheddar-")
        ? `cme_${slug.split("-")[1]}`
        : MOCK_CHEESES.find((c) => c.slug === slug)?.data_tier === "retail"
        ? "synthesized"
        : "usda_ndpsr",
    });
  }
  return out;
}

export function generateRetailSeries(slug: CheeseSlug, days = 90): RetailPoint[] {
  const wholesale = generateWholesaleSeries(slug, days);
  const markup = retailMarkup[slug] ?? 2.5;
  const rng = seededRandom(slug.length * 4242);
  return wholesale.map((p) => ({
    recorded_at: p.recorded_at,
    price_usd_lb: Number((p.price_usd_lb * markup * (1 + (rng() - 0.5) * 0.02)).toFixed(2)),
    region: "national",
  }));
}

export function latestWholesale(slug: CheeseSlug) {
  const series = generateWholesaleSeries(slug, 90);
  const last = series[series.length - 1];
  const prev = series[series.length - 2];
  const deltaPct = (last.price_usd_lb - prev.price_usd_lb) / prev.price_usd_lb;
  return { last, prev, deltaPct, series };
}

export function nationalRetail(slug: CheeseSlug): number {
  const s = generateRetailSeries(slug, 30);
  return s[s.length - 1].price_usd_lb;
}

// ---------- stores ----------
export const MOCK_STORES: Store[] = [
  { id: "s1", name: "Formaggio Kitchen", type: "cheesemonger", address: "244 Huron Ave", city: "Cambridge", state: "MA", zip: "02138", lat: 42.3853, lng: -71.1339 },
  { id: "s2", name: "Whole Foods River Street", type: "supermarket", address: "340 River St", city: "Cambridge", state: "MA", zip: "02139", lat: 42.3601, lng: -71.1056 },
  { id: "s3", name: "Cardullo's Gourmet Shoppe", type: "cheesemonger", address: "6 Brattle St", city: "Cambridge", state: "MA", zip: "02138", lat: 42.3736, lng: -71.1213 },
  { id: "s4", name: "Stop & Shop Memorial Drive", type: "supermarket", address: "180 Somerville Ave", city: "Somerville", state: "MA", zip: "02143", lat: 42.3849, lng: -71.1003 },
  { id: "s5", name: "Boston Public Market", type: "farmers_market", address: "100 Hanover St", city: "Boston", state: "MA", zip: "02108", lat: 42.3625, lng: -71.0590 },
  { id: "s6", name: "Murray's Cheese (Grand Central)", type: "cheesemonger", address: "Grand Central Terminal", city: "New York", state: "NY", zip: "10017", lat: 40.7527, lng: -73.9772 },
  { id: "s7", name: "Saxelby Cheesemongers", type: "cheesemonger", address: "120 Essex St", city: "New York", state: "NY", zip: "10002", lat: 40.7193, lng: -73.9879 },
  { id: "s8", name: "Bedford Cheese Shop", type: "cheesemonger", address: "229 Bedford Ave", city: "Brooklyn", state: "NY", zip: "11211", lat: 40.7141, lng: -73.9614 },
  { id: "s9", name: "Cowgirl Creamery", type: "cheesemonger", address: "1 Ferry Building", city: "San Francisco", state: "CA", zip: "94111", lat: 37.7956, lng: -122.3933 },
  { id: "s10", name: "Bi-Rite Market", type: "supermarket", address: "3639 18th St", city: "San Francisco", state: "CA", zip: "94110", lat: 37.7616, lng: -122.4214 },
];

// ---------- submissions ----------
export const MOCK_SUBMISSIONS: Submission[] = (() => {
  const out: Submission[] = [];
  let i = 0;
  for (const store of MOCK_STORES) {
    for (const cheese of MOCK_CHEESES.slice(0, 4)) {
      const base = nationalRetail(cheese.slug);
      const variance = ((store.id.charCodeAt(1) + cheese.slug.length) % 10) / 10 - 0.5;
      const storeBoost = store.type === "cheesemonger" ? 0.15 : -0.05;
      const price = Number((base * (1 + variance * 0.3 + storeBoost)).toFixed(2));
      out.push({
        id: `sub-${++i}`,
        store_id: store.id,
        cheese_id: cheese.id,
        price_usd_lb: price,
        photo_url: null,
        notes: null,
        created_at: new Date(Date.now() - i * 1000 * 60 * 60).toISOString(),
      });
    }
  }
  return out;
})();

export function mockNearby(lat: number, lng: number, limit = 10): Store[] {
  const withDist = MOCK_STORES.map((s) => {
    const dx = (s.lat - lat) * 111_000;
    const dy = (s.lng - lng) * 85_000;
    return { ...s, distance_m: Math.sqrt(dx * dx + dy * dy) };
  });
  withDist.sort((a, b) => (a.distance_m! - b.distance_m!));
  return withDist.slice(0, limit);
}

export function mockSubmissionsFor(storeId: string) {
  return MOCK_SUBMISSIONS.filter((s) => s.store_id === storeId);
}

const ZIP_CENTROIDS: Record<string, { lat: number; lng: number; city: string }> = {
  "02138": { lat: 42.3793, lng: -71.1290, city: "Cambridge, MA" },
  "02139": { lat: 42.3640, lng: -71.1040, city: "Cambridge, MA" },
  "02143": { lat: 42.3849, lng: -71.1003, city: "Somerville, MA" },
  "02108": { lat: 42.3580, lng: -71.0654, city: "Boston, MA" },
  "94110": { lat: 37.7506, lng: -122.4150, city: "San Francisco, CA" },
  "94111": { lat: 37.7956, lng: -122.3990, city: "San Francisco, CA" },
  "10001": { lat: 40.7465, lng: -73.9972, city: "New York, NY" },
  "10002": { lat: 40.7165, lng: -73.9870, city: "New York, NY" },
  "10003": { lat: 40.7312, lng: -73.9911, city: "New York, NY" },
  "10009": { lat: 40.7265, lng: -73.9788, city: "New York, NY" },
  "10012": { lat: 40.7257, lng: -73.9982, city: "New York, NY" },
  "10013": { lat: 40.7205, lng: -74.0016, city: "New York, NY" },
  "10017": { lat: 40.7522, lng: -73.9722, city: "New York, NY" },
  "10019": { lat: 40.7644, lng: -73.9845, city: "New York, NY" },
  "10023": { lat: 40.7767, lng: -73.9815, city: "New York, NY" },
  "10025": { lat: 40.7995, lng: -73.9553, city: "New York, NY" },
  "10031": { lat: 40.8253, lng: -73.9504, city: "New York, NY" },
  "10451": { lat: 40.8176, lng: -73.9212, city: "Bronx, NY" },
  "10462": { lat: 40.8439, lng: -73.8604, city: "Bronx, NY" },
  "11101": { lat: 40.7449, lng: -73.9393, city: "Queens, NY" },
  "11373": { lat: 40.7345, lng: -73.8705, city: "Queens, NY" },
  "11375": { lat: 40.7229, lng: -73.8448, city: "Queens, NY" },
  "11201": { lat: 40.6974, lng: -73.9904, city: "Brooklyn, NY" },
  "11211": { lat: 40.7141, lng: -73.9614, city: "Brooklyn, NY" },
  "11215": { lat: 40.6669, lng: -73.9903, city: "Brooklyn, NY" },
  "11216": { lat: 40.6804, lng: -73.9500, city: "Brooklyn, NY" },
  "11238": { lat: 40.6765, lng: -73.9655, city: "Brooklyn, NY" },
  "11432": { lat: 40.7182, lng: -73.7759, city: "Queens, NY" },
  "10301": { lat: 40.6274, lng: -74.0756, city: "Staten Island, NY" },
  "10314": { lat: 40.5999, lng: -74.1502, city: "Staten Island, NY" },
};

export function zipCentroid(zip: string) {
  return ZIP_CENTROIDS[zip] ?? { lat: 42.3640, lng: -71.1040, city: "Cambridge, MA" };
}

const zipPolygon = (
  zip: string,
  city: string,
  centroid_lat: number,
  centroid_lng: number,
  bbox: [number, number, number, number],
): ZipArea => {
  const [w, s, e, n] = bbox;
  return {
    zip,
    city,
    state: "NY",
    centroid_lat,
    centroid_lng,
    bbox,
    source: "NYC MODZCTA simplified mock",
    boundary_geojson: {
      type: "Feature",
      properties: { zip },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [w, s],
            [e, s],
            [e, n],
            [w, n],
            [w, s],
          ],
        ],
      },
    },
  };
};

export const MOCK_ZIP_AREAS: ZipArea[] = [
  zipPolygon("10002", "New York", 40.7165, -73.987, [-74.002, 40.704, -73.974, 40.7285]),
  zipPolygon("10003", "New York", 40.7312, -73.9911, [-74.0015, 40.722, -73.979, 40.7425]),
  zipPolygon("10017", "New York", 40.7522, -73.9722, [-73.984, 40.744, -73.9635, 40.7595]),
  zipPolygon("11211", "Brooklyn", 40.7141, -73.9614, [-73.9775, 40.7005, -73.936, 40.7295]),
];

const MOCK_PRICE_OBSERVATIONS: {
  store_id: string;
  cheese_id: string;
  price_usd_lb: number;
  observed_at: string;
  source_name: string;
  confidence: string;
}[] = [
  { store_id: "s6", cheese_id: "c1", price_usd_lb: 13.99, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
  { store_id: "s6", cheese_id: "c4", price_usd_lb: 11.99, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
  { store_id: "s7", cheese_id: "c1", price_usd_lb: 14.5, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
  { store_id: "s7", cheese_id: "c16", price_usd_lb: 12, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
  { store_id: "s8", cheese_id: "c1", price_usd_lb: 13.5, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
  { store_id: "s8", cheese_id: "c8", price_usd_lb: 12.99, observed_at: "2026-04-15", source_name: "curated shelf observation", confidence: "verified" },
];

export function mockZipArea(zip: string): ZipArea | null {
  return MOCK_ZIP_AREAS.find((z) => z.zip === zip) ?? null;
}

export function mockPricedStoresByZip(zip: string, cheeseSlug?: CheeseSlug | null): PricedStore[] {
  const stores = MOCK_STORES.filter((s) => s.zip === zip);
  const cheese = cheeseSlug ? MOCK_CHEESES.find((c) => c.slug === cheeseSlug) : null;

  return stores.flatMap((store): PricedStore[] => {
      const observations = MOCK_PRICE_OBSERVATIONS
        .filter((obs) => obs.store_id === store.id)
        .filter((obs) => !cheese || obs.cheese_id === cheese.id)
        .sort((a, b) => b.observed_at.localeCompare(a.observed_at));
      const latest = observations[0];
      if (!latest) return [];
      const latestCheese = MOCK_CHEESES.find((c) => c.id === latest.cheese_id);
      return [{
        ...store,
        latestPrice: latest.price_usd_lb,
        cheeseLabel: latestCheese?.display_name,
        cheeseSlugFocused: cheeseSlug ?? latestCheese?.slug,
        observedAt: latest.observed_at,
        priceSource: latest.source_name,
        priceConfidence: latest.confidence,
      }];
    });
}
