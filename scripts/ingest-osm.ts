import { ingestOsmStores } from "@/lib/ingest/osm";

ingestOsmStores()
  .then((r) => {
    console.log("OSM ingest:", r);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
