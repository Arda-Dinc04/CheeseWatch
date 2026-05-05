// Run with: pnpm ingest:cme
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in env
// (loaded automatically by package.json scripts via Node --env-file=.env.local).
import { ingestCmeSpot } from "@/lib/ingest/cme";

ingestCmeSpot()
  .then((r) => {
    console.log("CME ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
