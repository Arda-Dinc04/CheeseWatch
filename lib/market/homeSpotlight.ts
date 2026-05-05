import type { CheeseSlug } from "@/lib/types";

/** Shown first on the homepage — flagship wholesale + recognizable retail benchmarks. */
export const HOMEPAGE_SPOTLIGHT_SLUGS = [
  "cheddar-block",
  "mozzarella",
  "cheddar-barrel",
  "cream-cheese",
  "sharp-cheddar",
] as const satisfies readonly CheeseSlug[];

export type HomepageSpotlightSlug = (typeof HOMEPAGE_SPOTLIGHT_SLUGS)[number];
