"use client";

import { useEffect, useRef, useState } from "react";
import Map, { Layer, Marker, NavigationControl, Popup, Source, type MapRef } from "react-map-gl/maplibre";
import type { ViewStateChangeEvent } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { formatUsd } from "@/lib/utils";
import type { Store, ZipArea } from "@/lib/types";
import { MAP_STYLES, type MapStyleKey } from "@/components/map/styles";

type Pin = Store & {
  latestPrice?: number;
  cheeseLabel?: string;
  submissionCount?: number;
  priceMinUsd?: number;
  priceMaxUsd?: number;
  observedAt?: string;
  priceSource?: string;
  priceConfidence?: string;
  priceKind?: "verified" | "estimated" | "community" | "unknown";
  brandLabel?: string;
  markerLabel?: string;
  markerBg?: string;
  markerFg?: string;
  scrapePolicy?: string;
};

const TYPE_LABEL: Record<Store["type"], string> = {
  cheesemonger: "CH",
  supermarket: "G",
  farmers_market: "FM",
  dairy: "DY",
  other: "?",
};

const PRICE_META = {
  verified: { label: "Verified", dot: "bg-emerald-600", ring: "ring-emerald-500/70" },
  community: { label: "Community", dot: "bg-emerald-600", ring: "ring-emerald-500/70" },
  estimated: { label: "Estimated chain price", dot: "bg-amber-500", ring: "ring-amber-500/70" },
  unknown: { label: "Unknown", dot: "bg-ink/35", ring: "ring-ink/20" },
} as const;

export function StoreMap({
  pins,
  center,
  styleKey,
  showUserDot,
  zipArea,
}: {
  pins: Pin[];
  center: { lat: number; lng: number };
  styleKey: MapStyleKey;
  showUserDot?: boolean;
  zipArea?: ZipArea | null;
}) {
  const [active, setActive] = useState<string | null>(null);
  const mapRef = useRef<MapRef | null>(null);
  const style = MAP_STYLES.find((s) => s.key === styleKey) ?? MAP_STYLES[0];

  const [vw, setVw] = useState(() => ({
    longitude: center.lng,
    latitude: center.lat,
    zoom: 12,
  }));

  useEffect(() => {
    setVw((prev) => ({
      ...prev,
      longitude: center.lng,
      latitude: center.lat,
    }));
  }, [center.lng, center.lat]);

  useEffect(() => {
    if (!zipArea?.bbox || !mapRef.current) return;
    mapRef.current.fitBounds(
      [
        [zipArea.bbox[0], zipArea.bbox[1]],
        [zipArea.bbox[2], zipArea.bbox[3]],
      ],
      { padding: 56, duration: 700 },
    );
  }, [zipArea]);

  const activePin = active ? pins.find((x) => x.id === active) : undefined;

  return (
    <div className="rounded-2xl overflow-hidden ring-cheese h-[70vh] min-h-[480px]">
      <Map
        ref={mapRef}
        {...vw}
        onMove={(e: ViewStateChangeEvent) => setVw(e.viewState)}
        mapStyle={style.url as any}
        attributionControl={true}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" />

        {zipArea ? (
          <Source id="zip-area" type="geojson" data={zipArea.boundary_geojson as any}>
            <Layer
              id="zip-area-fill"
              type="fill"
              paint={{
                "fill-color": "#f59e0b",
                "fill-opacity": 0.18,
              }}
            />
            <Layer
              id="zip-area-line"
              type="line"
              paint={{
                "line-color": "#92400e",
                "line-opacity": 0.9,
                "line-width": 3,
                "line-dasharray": [2, 1],
              }}
            />
          </Source>
        ) : null}

        {showUserDot ? (
          <Marker longitude={center.lng} latitude={center.lat} anchor="center">
            <div className="relative">
              <span className="block h-3 w-3 rounded-full bg-mold ring-2 ring-white shadow-md" />
              <span className="absolute inset-0 -m-2 rounded-full bg-mold/30 animate-ping" />
            </div>
          </Marker>
        ) : null}

        {pins.map((p) => (
          <Marker
            key={p.id}
            longitude={p.lng}
            latitude={p.lat}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setActive(p.id);
            }}
          >
            {(() => {
              const kind = p.priceKind ?? (p.latestPrice ? "verified" : "unknown");
              const priceMeta = PRICE_META[kind] ?? PRICE_META.unknown;
              const markerLabel = p.markerLabel ?? TYPE_LABEL[p.type];
              const markerBg = p.markerBg ?? (p.type === "other" ? "#e5e7eb" : "#fff7df");
              const markerFg = p.markerFg ?? "#23180d";
              return (
            <button
              type="button"
              className={[
                "relative min-w-9 h-8 rounded-md px-2 text-[11px] font-black tracking-tight",
                "shadow-md ring-2 border border-white/80 hover:scale-110 transition",
                "flex items-center justify-center tabular-nums",
                priceMeta.ring,
              ].join(" ")}
              style={{ backgroundColor: markerBg, color: markerFg }}
              aria-label={p.name}
              title={p.name}
            >
              {markerLabel}
              <span
                className={[
                  "absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white",
                  priceMeta.dot,
                ].join(" ")}
                aria-hidden
              />
            </button>
              );
            })()}
          </Marker>
        ))}

        {activePin ? (
          <Popup
            longitude={activePin.lng}
            latitude={activePin.lat}
            anchor="top"
            onClose={() => setActive(null)}
            closeOnClick={false}
            offset={12}
          >
            <div className="text-sm">
              <div className="font-semibold">{activePin.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-semibold text-ink/70">
                  {activePin.brandLabel ?? activePin.type.replace("_", " ")}
                </span>
                <span
                  className={[
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    activePin.priceKind === "estimated"
                      ? "bg-amber-100 text-amber-900"
                      : activePin.priceKind === "verified" || activePin.priceKind === "community"
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-ink/5 text-ink/55",
                  ].join(" ")}
                >
                  {PRICE_META[activePin.priceKind ?? (activePin.latestPrice ? "verified" : "unknown")].label}
                </span>
              </div>
              <div className="text-ink/60 text-xs">
                {activePin.address}
                {activePin.city ? `, ${activePin.city}` : ""}
                {activePin.state ? `, ${activePin.state}` : ""}
              </div>
              {activePin.latestPrice ? (
                <div className="mt-1 text-xs">
                  {activePin.priceKind === "estimated" ? "Estimate" : "Latest"}:{" "}
                  <strong>{formatUsd(activePin.latestPrice)}/lb</strong>
                  {activePin.cheeseLabel ? <> ({activePin.cheeseLabel})</> : null}
                  {activePin.observedAt || activePin.priceSource ? (
                    <div className="text-[11px] text-ink/55 mt-0.5">
                      {activePin.priceSource ?? "price observation"}
                      {activePin.observedAt ? ` · ${activePin.observedAt.slice(0, 10)}` : ""}
                    </div>
                  ) : null}
                  {typeof activePin.submissionCount === "number" &&
                  activePin.submissionCount > 1 &&
                  activePin.priceMinUsd != null ? (
                    <div className="text-[11px] text-ink/55 mt-0.5">
                      {activePin.submissionCount} community tips · spread{" "}
                      {formatUsd(activePin.priceMinUsd)}–{formatUsd(activePin.priceMaxUsd!)}/lb
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="mt-1 text-xs text-ink/50">
                  Price unknown
                  {activePin.cheeseLabel ? ` for ${activePin.cheeseLabel}` : ""}.
                </div>
              )}
            </div>
          </Popup>
        ) : null}
      </Map>
    </div>
  );
}
