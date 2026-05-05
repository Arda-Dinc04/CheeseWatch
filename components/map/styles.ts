// Map style presets. Carto serves free vector basemaps; OSM is the raster fallback.
// All styles include their own attribution.

import type { StyleSpecification } from "maplibre-gl";

export type MapStyleKey = "minimal" | "voyager" | "dark" | "streets";

export const MAP_STYLES: { key: MapStyleKey; label: string; emoji: string; url: string | StyleSpecification }[] = [
  {
    key: "minimal",
    label: "Minimal",
    emoji: "⚪",
    url: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  },
  {
    key: "voyager",
    label: "Voyager",
    emoji: "🗺️",
    url: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
  },
  {
    key: "dark",
    label: "Dark",
    emoji: "🌑",
    url: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  },
  {
    key: "streets",
    label: "Streets",
    emoji: "🛣️",
    url: {
      version: 8,
      sources: {
        osm: {
          type: "raster",
          tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          tileSize: 256,
          attribution: "© OpenStreetMap contributors",
        },
      },
      layers: [{ id: "osm", type: "raster", source: "osm" }],
    } as StyleSpecification,
  },
];

export const DEFAULT_STYLE: MapStyleKey = "minimal";
