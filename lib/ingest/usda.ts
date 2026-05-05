// Weekly USDA retail dairy ingest.
// This intentionally refuses to write synthetic retail prices unless
// ALLOW_SYNTHETIC_INGEST=1. Wire this to USDA AMS My Market News/MARS or an
// audited CSV export before using it for production data.

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { CheeseSlug } from "@/lib/types";

const REGIONS = ["national", "northeast", "midwest", "south", "west"] as const;

/** National retail avg $/lb (stub) — aligns with lib/mock/catalog slugs only. */
const BASELINE_RETAIL_PER_LB: Record<CheeseSlug, number> = {
  "cheddar-block": 5.49,
  "cheddar-barrel": 5.39,
  "process-american": 4.99,
  mozzarella: 5.19,
  swiss: 6.59,
  "monterey-jack": 5.89,
  muenster: 6.19,
  provolone: 6.29,
  "sharp-cheddar": 6.89,
  "american-singles": 4.29,
  "string-mozzarella": 5.79,
  "grated-parmesan": 12.49,
  "cottage-cheese": 4.59,
  "cream-cheese": 4.89,
  ricotta: 5.69,
  feta: 7.79,
};

export async function ingestUsdaRetail(): Promise<{ inserted: number }> {
  if (process.env.ALLOW_SYNTHETIC_INGEST !== "1") {
    throw new Error(
      "USDA retail ingest is not wired to an authoritative feed yet. Set ALLOW_SYNTHETIC_INGEST=1 only for local demos.",
    );
  }

  const sb = supabaseAdmin();
  const today = new Date().toISOString().slice(0, 10);
  const { data: cheeses, error: cErr } = await sb.from("cheeses").select("id, slug");
  if (cErr) throw cErr;

  const rows: Array<{
    cheese_id: string;
    region: string;
    price_usd_lb: number;
    recorded_at: string;
    source: string;
  }> = [];

  for (const c of cheeses ?? []) {
    const base = BASELINE_RETAIL_PER_LB[c.slug as CheeseSlug];
    if (base == null) continue;
    for (const region of REGIONS) {
      const variance = ({
        national: 0,
        northeast: 0.05,
        midwest: -0.04,
        south: -0.02,
        west: 0.07,
      } as const)[region];
      rows.push({
        cheese_id: c.id,
        region,
        price_usd_lb: Number((base * (1 + variance)).toFixed(2)),
        recorded_at: today,
        source: "usda_retail",
      });
    }
  }

  const { error } = await sb
    .from("prices_retail")
    .upsert(rows, { onConflict: "cheese_id,region,recorded_at" });
  if (error) throw error;
  return { inserted: rows.length };
}
