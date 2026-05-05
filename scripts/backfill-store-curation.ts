import { supabaseAdmin } from "@/lib/supabase/admin";
import { curateStore } from "@/lib/market/brandCuration";
import type { Store } from "@/lib/types";

async function main() {
  const sb = supabaseAdmin();
  const pageSize = 1000;
  let offset = 0;
  let updated = 0;

  for (;;) {
    const { data, error } = await sb
      .from("stores")
      .select("id, name, type, lat, lng, is_curated")
      .order("id")
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    const stores = (data as Store[]) ?? [];
    if (!stores.length) break;

    const rows = stores.map((store) => ({
      id: store.id,
      name: store.name,
      type: store.type,
      lat: store.lat,
      lng: store.lng,
      ...curateStore(store),
    }));

    const { error: updateError } = await sb.from("stores").upsert(rows, { onConflict: "id" });
    if (updateError) throw updateError;
    updated += rows.length;
    if (stores.length < pageSize) break;
    offset += pageSize;
  }

  console.log(`Backfilled curation for ${updated} stores`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
