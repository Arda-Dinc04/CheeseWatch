import { writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { mkdir } from "node:fs/promises";
import { supabaseAdmin } from "@/lib/supabase/admin";

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function main() {
  const outPath = process.argv[2] ?? "data/nyc-cheese-prices.csv";
  const zip = process.argv[3];
  const sb = supabaseAdmin();

  let query = sb
    .from("stores")
    .select("external_id, name, zip")
    .eq("data_source", "ny_agm_retail_food_stores")
    .not("external_id", "is", null)
    .order("zip")
    .order("name");

  if (zip) query = query.eq("zip", zip);

  const { data, error } = await query.limit(20000);
  if (error) throw error;

  const header = [
    "license_number",
    "store_name",
    "zip",
    "cheese_slug",
    "price_usd_lb",
    "observed_at",
    "source_name",
    "source_url",
    "confidence",
    "notes",
  ];

  const rows = (data ?? []).map((store) => [
    store.external_id,
    store.name,
    store.zip,
    "cheddar-block",
    "",
    new Date().toISOString().slice(0, 10),
    "receipt audit",
    "",
    "verified",
    "",
  ]);

  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(
    outPath,
    [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n") + "\n",
  );

  console.log(`Wrote ${rows.length} rows to ${outPath}`);
  if (zip) console.log(`Filtered to ZIP ${zip}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
