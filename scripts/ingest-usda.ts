import { ingestUsdaRetail } from "@/lib/ingest/usda";

ingestUsdaRetail()
  .then((r) => {
    console.log("USDA ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
