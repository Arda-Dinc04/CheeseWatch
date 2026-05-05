import { MapClient } from "@/components/map/MapClient";
import { getCheeseBySlug, getPricedStoresByZip, getZipArea } from "@/lib/data";
import type { CheeseSlug } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = { lat?: string; lng?: string; zip?: string; cheese?: string; showAll?: string };

export default async function MapPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lat = sp.lat ? Number(sp.lat) : undefined;
  const lng = sp.lng ? Number(sp.lng) : undefined;
  const zip = typeof sp.zip === "string" && /^\d{5}$/.test(sp.zip) ? sp.zip : null;
  const includeAllImported = sp.showAll === "1";
  const cheeseParam = typeof sp.cheese === "string" ? sp.cheese : undefined;
  const cheeseRow = cheeseParam ? await getCheeseBySlug(cheeseParam as CheeseSlug) : null;
  const cheeseSlug = cheeseRow?.slug ?? null;
  const zipArea = zip ? await getZipArea(zip) : null;
  const initialPins = zip
    ? await getPricedStoresByZip(zip, cheeseSlug as CheeseSlug | null, { includeAllImported })
    : undefined;
  const areaLat = zipArea?.centroid_lat;
  const areaLng = zipArea?.centroid_lng;

  return (
    <div className="space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="display text-3xl font-extrabold">The cheese map</h1>
          <p className="text-sm text-ink/60">
            Local shelf-price evidence for the cheese index. NYC ZIP maps show curated cheese-capable stores by
            default; prices are verified, estimated, or left unknown.
          </p>
          {cheeseRow ? (
            <p className="text-xs text-cheddar mt-1 font-semibold">
              Checking {cheeseRow.emoji} {cheeseRow.display_name} shelf prices.
            </p>
          ) : null}
          {zip ? (
            <p className="text-xs text-ink/55 mt-1">
              Focused on ZIP {zip}
              {zipArea ? ` · ${zipArea.city}, ${zipArea.state}` : " · boundary pending"}.
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-xs text-ink/60">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-600" /> verified
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> estimated
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-ink/35" /> unknown
          </span>
        </div>
      </header>
      <MapClient
        initialLat={areaLat ?? lat}
        initialLng={areaLng ?? lng}
        cheeseSlug={cheeseSlug}
        zipCode={zip}
        zipArea={zipArea}
        initialPins={initialPins}
        includeAllImported={includeAllImported}
      />
    </div>
  );
}
