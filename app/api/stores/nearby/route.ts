import { NextResponse } from "next/server";
import {
  getCheeses,
  getNearbyStores,
  getSubmissionRollupForStores,
  getSubmissionsForStore,
} from "@/lib/data";
import type { CheeseSlug } from "@/lib/types";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat") ?? "42.3640");
  const lng = Number(url.searchParams.get("lng") ?? "-71.1040");
  const limit = Number(url.searchParams.get("limit") ?? "50");
  const enrich = url.searchParams.get("enrich") === "1";
  const cheeseSlugParam = url.searchParams.get("cheeseSlug");

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const stores = await getNearbyStores(lat, lng, Math.min(limit, 100));
  if (!enrich) return NextResponse.json({ stores });

  const cheeses = await getCheeses();
  const cheeseById = new Map(cheeses.map((c) => [c.id, c]));
  const cheeseSlug =
    cheeseSlugParam && cheeses.some((c) => c.slug === cheeseSlugParam)
      ? (cheeseSlugParam as CheeseSlug)
      : null;
  const slugFocusCheeseName = cheeses.find((c) => c.slug === cheeseSlug)?.display_name ?? null;

  const storeIds = stores.map((s) => s.id);
  let rollups: Awaited<ReturnType<typeof getSubmissionRollupForStores>> = new Map();

  if (cheeseSlug) {
    rollups = await getSubmissionRollupForStores(storeIds, cheeseSlug);
  }

  const enriched = await Promise.all(
    stores.map(async (s) => {
      let latestPrice: number | undefined;
      let cheeseLabel: string | undefined;
      let submissionCount: number | undefined;
      let priceMinUsd: number | undefined;
      let priceMaxUsd: number | undefined;

      const roll = cheeseSlug ? rollups.get(s.id) : undefined;
      if (roll && cheeseSlug) {
        latestPrice = roll.latestUsd;
        cheeseLabel = slugFocusCheeseName ?? undefined;
        submissionCount = roll.count;
        if (roll.count > 1) {
          priceMinUsd = roll.minUsd;
          priceMaxUsd = roll.maxUsd;
        }
      }

      if (latestPrice == null && !cheeseSlug) {
        const subs = await getSubmissionsForStore(s.id);
        const latest = subs[0];
        latestPrice = latest?.price_usd_lb;
        cheeseLabel = latest ? cheeseById.get(latest.cheese_id)?.display_name : undefined;
      }

      return {
        ...s,
        latestPrice,
        cheeseLabel: cheeseSlug ? slugFocusCheeseName ?? cheeseLabel : cheeseLabel,
        cheeseSlugFocused: cheeseSlug ?? undefined,
        submissionCount,
        priceMinUsd,
        priceMaxUsd,
      };
    }),
  );

  return NextResponse.json({ stores: enriched });
}
