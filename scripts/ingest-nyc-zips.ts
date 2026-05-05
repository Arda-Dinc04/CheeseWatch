import { ingestNycZipAreas } from "@/lib/ingest/nyc";

ingestNycZipAreas()
  .then((r) => {
    console.log("NYC ZIP ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
