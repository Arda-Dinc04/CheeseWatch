"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreMap } from "@/components/map/StoreMap";
import { MAP_STYLES, DEFAULT_STYLE, type MapStyleKey } from "@/components/map/styles";
import { cn } from "@/lib/utils";
import type { PricedStore, Store, ZipArea } from "@/lib/types";

type Pin = Store & {
  latestPrice?: number;
  cheeseLabel?: string;
  cheeseSlugFocused?: string;
  submissionCount?: number;
  priceMinUsd?: number;
  priceMaxUsd?: number;
  priceKind?: "verified" | "estimated" | "community" | "unknown";
};

const DEFAULT_CENTER = { lat: 42.364, lng: -71.104 }; // Cambridge, MA

const GEO: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 24000,
  maximumAge: 60_000,
};

const GEO_PRECISE: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 28000,
  maximumAge: 0,
};

type LocStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "permission_denied"
  | "timed_out"
  | "unavailable"
  | "unsupported"
  | "fallback";

export function MapClient({
  initialLat,
  initialLng,
  cheeseSlug = null,
  zipCode = null,
  zipArea = null,
  initialPins,
  includeAllImported = false,
}: {
  initialLat?: number;
  initialLng?: number;
  cheeseSlug?: string | null;
  zipCode?: string | null;
  zipArea?: ZipArea | null;
  initialPins?: PricedStore[];
  includeAllImported?: boolean;
}) {
  const router = useRouter();
  const hasUrlSeed = initialLat != null && initialLng != null && Number.isFinite(initialLat) && Number.isFinite(initialLng);
  const hasZipSeed = Boolean(zipCode);
  /** User asked for GPS despite arriving with ?lat/&lng from a zip deeplink. */
  const [prioritizeMyLocation, setPrioritizeMyLocation] = useState(false);
  const anchored = (hasUrlSeed || hasZipSeed) && !prioritizeMyLocation;

  const [center, setCenter] = useState(
    hasUrlSeed ? { lat: initialLat!, lng: initialLng! } : DEFAULT_CENTER,
  );
  const [pins, setPins] = useState<Pin[]>(initialPins ?? []);
  const [status, setStatus] = useState<LocStatus>(hasUrlSeed ? "fallback" : "idle");
  const [loadingPins, setLoadingPins] = useState(false);
  const [styleKey, setStyleKey] = useState<MapStyleKey>(DEFAULT_STYLE);
  const [usePreciseGps, setUsePreciseGps] = useState(false);
  const usePreciseGpsRef = useRef(usePreciseGps);
  usePreciseGpsRef.current = usePreciseGps;

  // Sync map seed when navigating between zip-centered URLs.
  useEffect(() => {
    if (!hasUrlSeed || prioritizeMyLocation) return;
    setCenter({ lat: initialLat!, lng: initialLng! });
    setStatus("fallback");
  }, [initialLat, initialLng, hasUrlSeed, prioritizeMyLocation]);

  useEffect(() => {
    if (!hasZipSeed) return;
    setPins(initialPins ?? []);
  }, [hasZipSeed, initialPins]);

  const fetchPins = useCallback(
    async (lat: number, lng: number) => {
      setLoadingPins(true);
      try {
        const cheeseQ =
          cheeseSlug && cheeseSlug.length > 0
            ? `&cheeseSlug=${encodeURIComponent(cheeseSlug)}`
            : "";
        const res = await fetch(
          `/api/stores/nearby?lat=${lat}&lng=${lng}&limit=50&enrich=1${cheeseQ}`,
        );
        const body = await res.json();
        setPins(body.stores ?? []);
      } finally {
        setLoadingPins(false);
      }
    },
    [cheeseSlug],
  );

  useEffect(() => {
    if (hasZipSeed && !prioritizeMyLocation) return;
    fetchPins(center.lat, center.lng);
  }, [center.lat, center.lng, fetchPins, hasZipSeed, prioritizeMyLocation]);

  const startGeolocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("requesting");

    const onOk = (pos: GeolocationPosition) => {
      setStatus("granted");
      setCenter({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      });
    };

    const onErr = (err: GeolocationPositionError) => {
      if (err.code === err.PERMISSION_DENIED) setStatus("permission_denied");
      else if (err.code === err.TIMEOUT) setStatus("timed_out");
      else setStatus("unavailable");
    };

    const opts = usePreciseGpsRef.current ? GEO_PRECISE : GEO;
    navigator.geolocation.getCurrentPosition(onOk, onErr, opts);
  }, []);

  // When not anchored on ?lat/&lng, request GPS whenever that becomes allowed (opens /map, or taps "My location" from zip).
  useEffect(() => {
    if (anchored) {
      setStatus("fallback");
      return;
    }
    startGeolocation();
  }, [anchored, startGeolocation]);

  const onCenterOnMeClick = () => {
    if (hasUrlSeed && !prioritizeMyLocation) {
      setPrioritizeMyLocation(true);
      return;
    }
    startGeolocation();
  };

  const onRetryFineClick = () => {
    setUsePreciseGps(true);
    startGeolocation();
  };

  const onToggleImportedStores = () => {
    if (!zipCode) return;
    const params = new URLSearchParams();
    params.set("zip", zipCode);
    if (cheeseSlug) params.set("cheese", cheeseSlug);
    if (!includeAllImported) params.set("showAll", "1");
    router.push(`/map?${params.toString()}`);
  };

  const counts = pins.reduce(
    (acc, pin) => {
      const kind = pin.priceKind ?? (pin.latestPrice ? "verified" : "unknown");
      acc[kind] += 1;
      return acc;
    },
    { verified: 0, estimated: 0, community: 0, unknown: 0 },
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="text-sm text-ink/70 flex-1 min-w-0">
          {status === "requesting" && "Finding you… (~25s timeout on flaky networks)"}
          {status === "granted" && "📍 Centered on your location."}
          {status === "permission_denied" && (
            <>
              Location blocked — staying on placeholder or link area until you change permissions.
              <span className="block text-xs text-ink/50 mt-1">
                Reset: lock icon → Site settings → Location → Allow, then Reload or tap Retry below.
              </span>
            </>
          )}
          {status === "timed_out" &&
            "Timed out locating you — staying on fallback. Try Retry (fine GPS)."}
          {status === "unavailable" &&
            "Position unavailable — check macOS/System Location for this browser, then Retry."}
          {status === "unsupported" && "Browser has no geolocation API."}
          {status === "fallback" &&
            hasZipSeed &&
            (includeAllImported
              ? `Showing all imported stores for ZIP ${zipCode}.`
              : `Showing cheese-capable stores for ZIP ${zipCode}.`)}
          {status === "fallback" &&
            !hasZipSeed &&
            hasUrlSeed &&
            "Pinned to linked area — use “My location” to jump to GPS."}
          {status === "idle" && "Loading map…"}
          {loadingPins ? <span className="ml-2 text-ink/40">loading pins…</span> : null}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {status !== "requesting" && (
            <>
              {hasZipSeed ? (
                <button
                  type="button"
                  onClick={onToggleImportedStores}
                  className={cn(
                    "rounded-full border text-xs font-semibold px-3 py-1.5 transition",
                    includeAllImported
                      ? "border-cheddar bg-butter/40 text-ink hover:bg-butter/60"
                      : "border-ink/15 bg-whey text-ink/70 hover:border-ink/30",
                  )}
                >
                  {includeAllImported ? "Curated only" : "All imported"}
                </button>
              ) : null}
              {(hasUrlSeed || status === "permission_denied" || status === "timed_out" || status === "unavailable") && (
                <button
                  type="button"
                  onClick={onCenterOnMeClick}
                  className="rounded-full bg-ink text-whey text-xs font-semibold px-3 py-1.5 hover:bg-cheddar transition"
                >
                  My location
                </button>
              )}
              {(status === "timed_out" || status === "unavailable") && (
                <button
                  type="button"
                  onClick={onRetryFineClick}
                  className="rounded-full border border-ink/20 bg-whey text-xs font-semibold px-3 py-1.5 hover:bg-butter/30 transition"
                >
                  Retry · fine GPS
                </button>
              )}
            </>
          )}
          <StyleSwitcher value={styleKey} onChange={setStyleKey} />
        </div>
      </div>

      <StoreMap
        pins={pins}
        center={center}
        styleKey={styleKey}
        showUserDot={status === "granted"}
        zipArea={zipArea}
      />

      <p className="text-xs text-ink/50">
        {hasZipSeed
          ? pins.length > 0
            ? `Showing ${pins.length} ${includeAllImported ? "imported" : "cheese-capable"} market${pins.length === 1 ? "" : "s"} in ZIP ${zipCode}.`
            : `No cheese-capable markets found in ZIP ${zipCode}.`
          : `Showing ${pins.length} closest tracked store${pins.length === 1 ? "" : "s"}.`}
        {cheeseSlug && pins.length > 0
          ? ` ${counts.verified + counts.community} verified/community, ${counts.estimated} estimated, ${counts.unknown} unknown for “${cheeseSlug}”.`
          : " Submit a price to grow coverage."}
      </p>
    </div>
  );
}

function StyleSwitcher({
  value,
  onChange,
}: {
  value: MapStyleKey;
  onChange: (k: MapStyleKey) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-ink/5 p-1 text-xs font-medium">
      {MAP_STYLES.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onChange(s.key)}
          className={cn(
            "rounded-full px-3 py-1 transition flex items-center gap-1",
            value === s.key ? "bg-ink text-whey shadow-sm" : "text-ink/60 hover:text-ink",
          )}
          title={s.label}
        >
          <span aria-hidden>{s.emoji}</span>
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  );
}
