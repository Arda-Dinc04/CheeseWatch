import { ingestNycReferenceData } from "@/lib/ingest/nyc";

ingestNycReferenceData()
  .then((r) => {
    console.log("NYC reference ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
