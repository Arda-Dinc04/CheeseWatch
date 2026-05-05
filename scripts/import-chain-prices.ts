import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { BRAND_META } from "@/lib/market/brandCuration";
import type { CheeseSlug } from "@/lib/types";

type CsvRow = {
  chain_key?: string;
  cheese_slug?: CheeseSlug;
  price_usd_lb?: string;
  observed_at?: string;
  source_name?: string;
  source_url?: string;
  confidence?: string;
  notes?: string;
};

function parseCsvLine(line: string) {
  const out: string[] = [];
  let current = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"' && quoted && next === '"') {
      current += '"';
      i++;
      continue;
    }
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      out.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  out.push(current);
  return out.map((value) => value.trim());
}

function parseCsv(text: string): CsvRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() && !line.trim().startsWith("#"));
  const [headerLine, ...body] = lines;
  if (!headerLine) return [];
  const headers = parseCsvLine(headerLine);
  return body.map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, i) => [header, values[i] ?? ""])) as CsvRow;
  });
}

function assertDate(value: string | undefined, rowNumber: number) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Row ${rowNumber}: observed_at must be YYYY-MM-DD`);
  }
  return value;
}

function assertPrice(value: string | undefined, rowNumber: number) {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0 || price >= 1000) {
    throw new Error(`Row ${rowNumber}: price_usd_lb must be a positive number under 1000`);
  }
  return Number(price.toFixed(4));
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    throw new Error("Usage: pnpm import:chain-prices data/nyc-chain-cheese-prices.csv");
  }

  const rows = parseCsv(await readFile(filePath, "utf8"));
  if (!rows.length) throw new Error(`${basename(filePath)} has no importable rows`);

  const allowedChains = new Set(BRAND_META.map((brand) => brand.chainKey));
  const sb = supabaseAdmin();
  const { data: cheeses, error: cheeseError } = await sb.from("cheeses").select("id, slug");
  if (cheeseError) throw cheeseError;
  const cheeseBySlug = new Map((cheeses ?? []).map((c) => [c.slug, c.id]));

  const insertRows = rows.map((row, index) => {
    const rowNumber = index + 2;
    if (!row.chain_key || !allowedChains.has(row.chain_key)) {
      throw new Error(`Row ${rowNumber}: unknown chain_key ${row.chain_key}`);
    }
    const cheeseId = row.cheese_slug ? cheeseBySlug.get(row.cheese_slug) : null;
    if (!cheeseId) throw new Error(`Row ${rowNumber}: unknown cheese_slug ${row.cheese_slug}`);

    return {
      chain_key: row.chain_key,
      cheese_id: cheeseId,
      price_usd_lb: assertPrice(row.price_usd_lb, rowNumber),
      observed_at: assertDate(row.observed_at, rowNumber),
      source_name: row.source_name || "manual chain audit",
      source_url: row.source_url || null,
      confidence: row.confidence || "estimated",
      notes: row.notes || null,
    };
  });

  const { error } = await sb.from("chain_price_observations").upsert(insertRows, {
    onConflict: "chain_key,cheese_id,observed_at,source_name",
  });
  if (error) throw error;
  console.log(`Imported ${insertRows.length} chain price observations from ${filePath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
