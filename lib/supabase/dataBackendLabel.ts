import { isSupabaseConfigured, supabaseServer } from "@/lib/supabase/server";

/**
 * Single-line UX hint about whether Postgres is wired and seeded.
 */
export async function getDataBackendLabel(): Promise<string> {
  if (!isSupabaseConfigured()) {
    return "Offline catalog: simulated data (missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in env).";
  }

  try {
    const sb = await supabaseServer();
    const { count, error } = await sb.from("cheeses").select("*", { count: "exact", head: true });

    if (error) {
      return `Catalog: Supabase error (${error.message}) — reads may fall back to simulated data.`;
    }

    const n = count ?? 0;
    if (n === 0) {
      return "Catalog: connected to Supabase, but cheeses table is empty — app uses simulated catalog until db/seed/cheeses.sql is applied.";
    }

    return `Catalog: Supabase Postgres (${n} cheeses). Benchmark charts use DB rows where present and demo fallbacks where feeds are absent. Store prices are labeled verified, estimated, or unknown.`;
  } catch (e) {
    return `Catalog: unexpected error talking to Supabase — ${String(e)}`;
  }
}
