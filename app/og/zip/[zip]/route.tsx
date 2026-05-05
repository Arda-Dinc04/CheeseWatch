import { ImageResponse } from "next/og";
import { getNationalRetail, getNearbyStores, getSubmissionsForStore, zipCentroid } from "@/lib/data";
import { classifyFairness, fairnessMeta } from "@/lib/pricing/fairness";

export const runtime = "nodejs";

const OG_SIZE = { width: 1200, height: 630 };

export async function GET(_req: Request, { params }: { params: Promise<{ zip: string }> }) {
  const { zip } = await params;
  const center = zipCentroid(zip);
  const stores = await getNearbyStores(center.lat, center.lng, 6);
  const benchmark = await getNationalRetail("cheddar-block");

  // Approximate index by averaging deltas across stores with submissions
  let total = 0;
  let n = 0;
  for (const s of stores) {
    const subs = await getSubmissionsForStore(s.id);
    const sub = subs.find((x) => x.cheese_id);
    if (sub) {
      total += (sub.price_usd_lb - benchmark) / benchmark;
      n++;
    }
  }
  const avg = n > 0 ? total / n : 0;
  const fairness = classifyFairness(benchmark * (1 + avg), benchmark);
  const meta = fairnessMeta[fairness];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#FBF6E9",
          fontFamily: "Inter",
          padding: 64,
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontSize: 64 }}>🧀</div>
          <div style={{ fontSize: 36, fontWeight: 800, color: "#1A1410" }}>CheeseWatch</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#1A1410", opacity: 0.6 }}>Cheese Index for</div>
          <div style={{ fontSize: 144, fontWeight: 800, color: "#C0392B", lineHeight: 1 }}>{zip}</div>
          <div style={{ fontSize: 32, color: "#1A1410", marginTop: 16 }}>{center.city}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ fontSize: 80 }}>{meta.emoji}</div>
          <div style={{ fontSize: 56, fontWeight: 700, color: "#1A1410" }}>{meta.label}</div>
          <div style={{ marginLeft: "auto", fontSize: 24, color: "#1A1410", opacity: 0.6 }}>
            cheesewatch.app
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
