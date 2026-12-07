import { useEffect, useMemo, useRef, useState } from "react";
import { GlassLens } from "@/components/liquid-glass/glass-lens";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { BackdropGrid } from "@/components/glass/BackdropGrid";
import { useAccentHex, useDarkMode } from "@/lib/glass-theme";

type Slice = {
  places: { name: string; lat: number; lon: number }[];
  signs: { code: string; name: string }[];
  points: [number, number, number][];
};

function km(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
}

export function TpdmMapIsland() {
  const [data, setData] = useState<Slice | null>(null);
  const [error, setError] = useState(false);
  const [placeIdx, setPlaceIdx] = useState(0);
  const [signIdx, setSignIdx] = useState(0);
  const [radius, setRadius] = useState(1.0);
  const [dark] = useDarkMode();
  const accent = useAccentHex();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    layer: import("leaflet").LayerGroup;
    circle: import("leaflet").Circle | null;
  } | null>(null);
  const fitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load Leaflet + data once on mount (component is hydrated with client:visible).
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      import("leaflet").then((m) => m.default),
      fetch("/data/tpdm-slice.json").then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Slice>;
      }),
      import("leaflet/dist/leaflet.css?inline").then((m) => m.default),
    ])
      .then(([L, slice, leafletCss]) => {
        if (cancelled) return;
        if (!document.getElementById("tpdm-leaflet-css")) {
          const style = document.createElement("style");
          style.id = "tpdm-leaflet-css";
          style.textContent = leafletCss;
          document.head.appendChild(style);
        }
        const el = mapContainerRef.current;
        if (!el) return;

        const map = L.map(el, {
          scrollWheelZoom: false,
          preferCanvas: true,
          zoomControl: true,
          attributionControl: true,
        });
        map.attributionControl.setPrefix(false);
        const hk = (path: string, attribution?: string) =>
          L.tileLayer(
            `https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/${path}/wgs84/{z}/{x}/{y}.png`,
            { maxZoom: 19, attribution },
          );
        hk(
          "basemap",
          '&copy; <a href="https://portal.csdi.gov.hk/">Lands Department</a> · Signs: Transport Department',
        ).addTo(map);
        hk("label/hk/en").addTo(map);
        const layer = L.layerGroup().addTo(map);
        map.setView([slice.places[0].lat, slice.places[0].lon], 14);

        leafletRef.current = { L, map, layer, circle: null };
        setData(slice);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
      if (fitTimerRef.current) clearTimeout(fitTimerRef.current);
      if (leafletRef.current) {
        leafletRef.current.map.remove();
        leafletRef.current = null;
      }
    };
  }, []);

  const pointsBySign = useMemo(() => {
    if (!data) return [];
    const grouped: [number, number][][] = data.signs.map(() => []);
    for (const [s, lon, lat] of data.points) {
      grouped[s]?.push([lon, lat]);
    }
    return grouped;
  }, [data]);

  const insideCount = useMemo(() => {
    if (!data) return 0;
    const p = data.places[placeIdx];
    let count = 0;
    for (const [lon, lat] of pointsBySign[signIdx] ?? []) {
      if (km(p.lat, p.lon, lat, lon) <= radius) count++;
    }
    return count;
  }, [data, pointsBySign, placeIdx, signIdx, radius]);

  // Repaint markers & radius circle whenever inputs or theme change.
  useEffect(() => {
    const lf = leafletRef.current;
    if (!lf || !data) return;

    const { L, layer } = lf;
    const p = data.places[placeIdx];
    const accentColor = accent;
    const mutedColor = dark ? "#a3a29c" : "#5d5d58";

    layer.clearLayers();
    for (const [lon, lat] of pointsBySign[signIdx] ?? []) {
      const d = km(p.lat, p.lon, lat, lon);
      if (d > 1.5) continue;
      const hit = d <= radius;
      L.circleMarker([lat, lon], {
        radius: hit ? 4 : 2.5,
        weight: hit ? 1.5 : 0,
        color: "#ffffff",
        fillColor: hit ? accentColor : mutedColor,
        fillOpacity: hit ? 0.95 : 0.35,
        interactive: false,
      }).addTo(layer);
    }

    const circle = L.circle([p.lat, p.lon], {
      radius: radius * 1000,
      color: accentColor,
      weight: 2,
      fillColor: accentColor,
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(layer);
    lf.circle = circle;

    L.circleMarker([p.lat, p.lon], {
      radius: 5,
      color: "#ffffff",
      weight: 2,
      fillColor: accentColor,
      fillOpacity: 1,
      interactive: false,
    }).addTo(layer);
  }, [data, pointsBySign, placeIdx, signIdx, radius, accent, dark]);

  // Smoothly fit bounds on place switch immediately, or after radius drag settles.
  useEffect(() => {
    const lf = leafletRef.current;
    if (!lf || !lf.circle) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lf.map.fitBounds(lf.circle.getBounds(), { padding: [16, 16], animate: !reduceMotion });
  }, [data, placeIdx]);

  useEffect(() => {
    const lf = leafletRef.current;
    if (!lf || !lf.circle) return;
    if (fitTimerRef.current) clearTimeout(fitTimerRef.current);
    fitTimerRef.current = setTimeout(() => {
      if (!leafletRef.current?.circle) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      leafletRef.current.map.fitBounds(leafletRef.current.circle.getBounds(), {
        padding: [16, 16],
        animate: !reduceMotion,
      });
    }, 180);
  }, [radius]);

  const signOptions = useMemo(
    () =>
      data
        ? data.signs.map((s, i) => ({
            value: String(i),
            label: `${s.name} (${s.code})`,
          }))
        : [],
    [data],
  );

  const currentPlace = data?.places[placeIdx];
  const currentSign = data?.signs[signIdx];

  return (
    <div id="tpdm-tryit" className="space-y-5">
      {/* Responsive Place selector: 2x2 grid on mobile, single row on sm+ with 2D GlassLens */}
      {data && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium text-ink">Place</span>
          <div
            role="radiogroup"
            aria-label="Place"
            data-glass-host=""
            className="relative isolate grid w-full grid-cols-2 gap-1 rounded-2xl bg-black/[0.06] p-1 sm:inline-flex sm:w-auto sm:rounded-full dark:bg-white/10"
          >
            <GlassLens value={placeIdx} />
            {data.places.map((p, i) => {
              const selected = i === placeIdx;
              return (
                <button
                  key={p.name}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPlaceIdx(i)}
                  className={`relative h-8 cursor-pointer rounded-xl px-3.5 text-[13px] font-semibold sm:rounded-full ${
                    selected
                      ? "text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-600 dark:[[data-glass-traveling]_&]:text-neutral-400"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {selected && (
                    <span
                      data-glass-highlight=""
                      className="absolute inset-0 rounded-xl bg-white shadow-xs sm:rounded-full dark:bg-neutral-700 [[data-glass-moving]_&]:opacity-0"
                    />
                  )}
                  <span className="relative z-20">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-4 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-6 lg:space-y-0">
        {/* Controls sidebar with subtle DOM grid so clear GlassSelect refracts real lines */}
        <div className="relative isolate flex flex-col justify-between gap-6 overflow-visible rounded-xl border border-line/70 p-4 sm:p-5">
          <BackdropGrid
            cols={24}
            rows={10}
            cellSize={38}
            className="rounded-xl"
            withGlow={true}
          />

          <div className="space-y-6">
            {data ? (
              <>
                <GlassSelect
                  label="Sign type"
                  tempo="quick"
                  className="w-full"
                  value={String(signIdx)}
                  onValueChange={(v) => {
                    if (v !== null) setSignIdx(Number(v));
                  }}
                  options={signOptions}
                />

                <div>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-ink">Distance</span>
                    <span className="font-mono text-xs font-medium text-accent tabular-nums">
                      {radius.toFixed(1)} km
                    </span>
                  </div>
                  <RangeSlider
                    label=""
                    showValue={false}
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={radius}
                    onChange={(v) => setRadius(Math.round(v * 10) / 10)}
                    color={accent}
                  />
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">
                {error
                  ? "The map could not load. Please refresh the page."
                  : "Loading the survey data…"}
              </p>
            )}
          </div>

          <p id="tpdm-count" aria-live="polite" className="border-t border-line pt-4 text-lg">
            {data && currentPlace && currentSign ? (
              <>
                <strong className="text-2xl font-bold tabular-nums text-accent">
                  {insideCount}
                </strong>{" "}
                {currentSign.name} sign{insideCount === 1 ? "" : "s"}{" "}
                <span className="font-mono text-sm text-muted">({currentSign.code})</span> within{" "}
                {radius.toFixed(1)} km of {currentPlace.name}
              </>
            ) : (
              <span className="text-muted">
                {error ? "Could not load survey data." : "Loading the survey data…"}
              </span>
            )}
          </p>
        </div>

        {/* Leaflet map */}
        <div
          id="tpdm-map"
          ref={mapContainerRef}
          className="h-[340px] w-full overflow-hidden rounded-lg border border-line bg-bg sm:h-[420px] lg:h-[560px]"
          role="img"
          aria-label="Map of the selected place with a circle showing the distance and dots for each sign inside it"
        />
      </div>
    </div>
  );
}
