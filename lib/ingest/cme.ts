// Daily CME spot ingest for cheddar block & barrel.
// This intentionally refuses to write synthetic prices unless ALLOW_SYNTHETIC_INGEST=1.
// Use a licensed CME feed or USDA Dairy Market News/MARS report parser before enabling
// production ingestion for cme_block/cme_barrel rows.

import { supabaseAdmin } from "@/lib/supabase/admin";

type Spot = { source: "cme_block" | "cme_barrel"; price_usd_lb: number; recorded_at: string };

export async function fetchCmeSpot(): Promise<Spot[]> {
  if (process.env.ALLOW_SYNTHETIC_INGEST !== "1") {
    throw new Error(
      "CME ingest is not wired to an authoritative feed yet. Set ALLOW_SYNTHETIC_INGEST=1 only for local demos.",
    );
  }

  // Local-demo-only fallback. Do not use for production data.
  const today = new Date().toISOString().slice(0, 10);
  const jitter = () => 1.7 + Math.random() * 0.4;
  return [
    { source: "cme_block", price_usd_lb: Number(jitter().toFixed(4)), recorded_at: today },
    { source: "cme_barrel", price_usd_lb: Number((jitter() - 0.05).toFixed(4)), recorded_at: today },
  ];
}

export async function ingestCmeSpot(): Promise<{ inserted: number }> {
  const sb = supabaseAdmin();
  const spots = await fetchCmeSpot();

  const { data: cheeses, error: cErr } = await sb
    .from("cheeses")
    .select("id, slug")
    .in("slug", ["cheddar-block", "cheddar-barrel"]);
  if (cErr) throw cErr;

  const slugMap = new Map(cheeses!.map((c) => [c.slug, c.id]));
  const rows = spots
    .map((s) => {
      const slug = s.source === "cme_block" ? "cheddar-block" : "cheddar-barrel";
      const cheese_id = slugMap.get(slug);
      if (!cheese_id) return null;
      return {
        cheese_id,
        source: s.source,
        price_usd_lb: s.price_usd_lb,
        recorded_at: s.recorded_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const { error } = await sb
    .from("prices_wholesale")
    .upsert(rows, { onConflict: "cheese_id,source,recorded_at" });
  if (error) throw error;
  return { inserted: rows.length };
}
