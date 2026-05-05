import type { Fairness } from "@/lib/types";

export function classifyFairness(storePrice: number, benchmark: number): Fairness {
  const delta = (storePrice - benchmark) / benchmark;
  if (delta < -0.05) return "great";
  if (delta <= 0.10) return "fair";
  return "overpriced";
}

export const fairnessMeta: Record<
  Fairness,
  { label: string; emoji: string; tone: string; chip: string }
> = {
  great: {
    label: "Below average",
    emoji: "🟢",
    tone: "text-emerald-700",
    chip: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  fair: {
    label: "Fairly priced",
    emoji: "🟡",
    tone: "text-amber-700",
    chip: "bg-amber-100 text-amber-800 border-amber-200",
  },
  overpriced: {
    label: "Overpriced",
    emoji: "🔴",
    tone: "text-cheddar",
    chip: "bg-red-100 text-red-800 border-red-200",
  },
};

export function zipToRegion(zip: string): "northeast" | "midwest" | "south" | "west" | "national" {
  if (!zip || zip.length < 1) return "national";
  const first = zip[0];
  if (["0", "1"].includes(first)) return "northeast";
  if (["2", "3"].includes(first)) return "south";
  if (["4", "5", "6"].includes(first)) return "midwest";
  if (["7"].includes(first)) return "south";
  if (["8", "9"].includes(first)) return "west";
  return "national";
}
