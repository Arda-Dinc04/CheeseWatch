import type { Store } from "@/lib/types";

export type BrandMeta = {
  key: string;
  chainKey: string;
  name: string;
  badge: string;
  bg: string;
  fg: string;
  policy: "estimated_ok" | "verified_only" | "unknown";
  patterns: RegExp[];
};

export type StoreCuration = {
  brand_key: string | null;
  chain_key: string | null;
  is_cheese_relevant: boolean;
  curation_status: "approved" | "hidden" | "review";
  curation_reason: string;
};

export const BRAND_META: BrandMeta[] = [
  brand("whole_foods", "whole_foods", "Whole Foods", "WF", "#0b5f3a", "#fffdf4", "estimated_ok", [
    /whole\s+foods/i,
  ]),
  brand("fairway", "fairway", "Fairway", "Fairway", "#17324d", "#fffdf4", "estimated_ok", [/fairway/i]),
  brand("h_mart", "h_mart", "H Mart", "HM", "#d71920", "#fffdf4", "estimated_ok", [/\bh\s*mart\b/i]),
  brand("trader_joes", "trader_joes", "Trader Joe's", "TJ", "#b32025", "#fffdf4", "estimated_ok", [
    /trader\s+joe/i,
  ]),
  brand("wegmans", "wegmans", "Wegmans", "Wegmans", "#315f45", "#fffdf4", "estimated_ok", [/wegmans/i]),
  brand("eataly", "eataly", "Eataly", "Eataly", "#24573f", "#fffdf4", "estimated_ok", [/\beataly\b/i]),
  brand("murrays", "murrays", "Murray's", "Murray's", "#f4b63d", "#23180d", "verified_only", [/murray'?s/i]),
  brand("saxelby", "saxelby", "Saxelby", "Saxelby", "#f0c86a", "#23180d", "verified_only", [/saxelby/i]),
  brand("zabars", "zabars", "Zabar's", "Zabar's", "#f58220", "#23180d", "estimated_ok", [/zabar'?s?/i]),
  brand("key_food", "key_food", "Key Food", "Key", "#0d4f8b", "#fffdf4", "estimated_ok", [/key\s+food/i]),
  brand("foodtown", "foodtown", "Foodtown", "Foodtown", "#0f6f3c", "#fffdf4", "estimated_ok", [/foodtown/i]),
  brand("gristedes", "gristedes", "Gristedes", "Gristedes", "#005baa", "#fffdf4", "estimated_ok", [/gristedes/i]),
  brand("dagostino", "dagostino", "D'Agostino", "DAG", "#003b71", "#fffdf4", "estimated_ok", [
    /d['’]?agostino/i,
  ]),
  brand("citarella", "citarella", "Citarella", "Citarella", "#0d3f67", "#fffdf4", "estimated_ok", [/citarella/i]),
  brand("union_market", "union_market", "Union Market", "Union", "#2d5930", "#fffdf4", "estimated_ok", [
    /union\s+market/i,
  ]),
  brand("westside_market", "westside_market", "Westside Market", "Westside", "#712f1f", "#fffdf4", "estimated_ok", [
    /westside\s+market/i,
  ]),
  brand("morton_williams", "morton_williams", "Morton Williams", "MW", "#224d80", "#fffdf4", "estimated_ok", [
    /morton\s+williams/i,
  ]),
  brand("netcost", "netcost", "NetCost", "NetCost", "#1b75bb", "#fffdf4", "estimated_ok", [/net\s*cost/i]),
  brand("associated", "associated", "Associated", "Assoc", "#1b5e20", "#fffdf4", "estimated_ok", [/associated/i]),
  brand("ctown", "ctown", "CTown", "CTown", "#f47b20", "#23180d", "estimated_ok", [/\bc[-\s]?town\b/i]),
  brand("fine_fare", "fine_fare", "Fine Fare", "Fine", "#bd1e2d", "#fffdf4", "estimated_ok", [/fine\s+fare/i]),
  brand("pioneer", "pioneer", "Pioneer", "Pioneer", "#005a9c", "#fffdf4", "estimated_ok", [/pioneer/i]),
  brand("met_food", "met_food", "Met Food", "Met", "#006341", "#fffdf4", "estimated_ok", [
    /\bmet\s+(food|fresh|market)\b/i,
  ]),
  brand("ideal_marketplace", "ideal_marketplace", "Ideal Marketplace", "Ideal", "#7b3f98", "#fffdf4", "estimated_ok", [
    /ideal\s+marketplace/i,
  ]),
];

const HIDE_PATTERNS = [
  /\bcvs\b/i,
  /pharmacy/i,
  /duane\s+reade/i,
  /walgreens/i,
  /rite\s+aid/i,
  /smoke\s+shop/i,
  /tobacco/i,
  /news\b/i,
  /newsstand/i,
  /\b7[-\s]?eleven\b/i,
  /sushi/i,
  /bento/i,
  /candy/i,
  /chocolate/i,
  /coffee/i,
  /juice/i,
  /lobby\s+stand/i,
  /vending/i,
  /convenience/i,
];

const GENERIC_GROCERY_PATTERNS = [
  /supermarket/i,
  /grocery/i,
  /market/i,
  /foods?\b/i,
  /fruit/i,
  /farm/i,
  /dairy/i,
];

function brand(
  key: string,
  chainKey: string,
  name: string,
  badge: string,
  bg: string,
  fg: string,
  policy: BrandMeta["policy"],
  patterns: RegExp[],
): BrandMeta {
  return { key, chainKey, name, badge, bg, fg, policy, patterns };
}

export function brandForStoreName(name: string): BrandMeta | null {
  return BRAND_META.find((meta) => meta.patterns.some((pattern) => pattern.test(name))) ?? null;
}

export function brandMetaByKey(key?: string | null): BrandMeta | null {
  return key ? BRAND_META.find((meta) => meta.key === key) ?? null : null;
}

export function curateStore(input: Pick<Store, "name" | "type" | "is_curated">): StoreCuration {
  const name = input.name ?? "";
  const brand = brandForStoreName(name);

  if (brand) {
    return {
      brand_key: brand.key,
      chain_key: brand.chainKey,
      is_cheese_relevant: true,
      curation_status: "approved",
      curation_reason: `allowlisted brand: ${brand.name}`,
    };
  }

  if (input.type === "cheesemonger" || input.type === "dairy") {
    return {
      brand_key: null,
      chain_key: null,
      is_cheese_relevant: true,
      curation_status: "approved",
      curation_reason: `${input.type.replace("_", " ")} category`,
    };
  }

  if (HIDE_PATTERNS.some((pattern) => pattern.test(name))) {
    return {
      brand_key: null,
      chain_key: null,
      is_cheese_relevant: false,
      curation_status: "hidden",
      curation_reason: "not a cheese-capable grocery format",
    };
  }

  if (input.is_curated || input.type === "farmers_market") {
    return {
      brand_key: null,
      chain_key: null,
      is_cheese_relevant: true,
      curation_status: "review",
      curation_reason: input.is_curated ? "manual curated store" : "market format needs review",
    };
  }

  if (GENERIC_GROCERY_PATTERNS.some((pattern) => pattern.test(name)) && input.type === "supermarket") {
    return {
      brand_key: null,
      chain_key: null,
      is_cheese_relevant: true,
      curation_status: "review",
      curation_reason: "generic grocery/supermarket match",
    };
  }

  return {
    brand_key: null,
    chain_key: null,
    is_cheese_relevant: false,
    curation_status: "hidden",
    curation_reason: "not matched to cheese-capable allowlist",
  };
}
