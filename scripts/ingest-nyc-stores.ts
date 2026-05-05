import { ingestNycRetailFoodStores } from "@/lib/ingest/nyc";

ingestNycRetailFoodStores()
  .then((r) => {
    console.log("NYC store ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
