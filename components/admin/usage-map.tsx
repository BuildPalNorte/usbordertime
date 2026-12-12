"use client";

import "leaflet/dist/leaflet.css";

import { accountLocationUrl, formatAccountLocation } from "@/lib/admin-insights";
import {
  boundsForPoints,
  bubbleRadius,
  formatMetricValue,
  MAP_METRICS,
  MAP_PRESET_BOUNDS,
  metricMeta,
  metricValue,
  nearbyOriginCount,
  originAreaSummary,
  rankedBridges,
  type AdminMapBridge,
  type AdminMapData,
  type AdminMapOrigin,
  type MapBounds,
  type MapMetric,
  type MapPresetId,
} from "@/lib/admin-map";
import { formatAgo, formatMoment } from "@/lib/admin-time";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { TONE_DOT, type Tone } from "@/lib/ports";
import type * as Leaflet from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Selected =
  | { kind: "bridge"; portNumber: string }
  | { kind: "origin"; id: string }
  | null;

type SideTab = "bridges" | "origins";
type BaseMapType = "map" | "satellite";

const LIGHT_BASE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const LIGHT_LABEL_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
const DARK_BASE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const DARK_LABEL_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_LABELS =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

const ESRI_ATTRIBUTION = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function compactNumber(value: number, metric: MapMetric): string {
  if (metric === "wait") return `${value}m`;
  if (value >= 10_000) return `${Math.round(value / 1000)}k`;
  if (value >= 1_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

function readDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const theme = document.documentElement.dataset.theme;
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type LeafletInternalMap = Leaflet.Map & {
  _stop?: () => void;
  _moveStart?: (zoomChanged: boolean, noMoveStart: boolean) => void;
  _move?: (center: Leaflet.LatLng, zoom: number, data?: { pinch?: boolean; round?: boolean }) => void;
  _moveEnd?: (zoomChanged: boolean) => void;
};

/**
 * Continuous 60/120fps wheel and trackpad pinch zoom around the cursor.
 * Replaces Leaflet's debounced 250ms discrete scroll steps with frame-rate independent
 * exponential easing via Leaflet's own `_move` hook, so zooming feels immediate and fluid.
 */
function attachSmoothWheelZoom(
  map: Leaflet.Map,
  container: HTMLElement,
): { cancel: () => void; detach: () => void } {
  const internal = map as LeafletInternalMap;
  let rafId: number | null = null;
  let active = false;
  let targetZoom = map.getZoom();
  let currentZoom = targetZoom;
  let cursorPoint: Leaflet.Point | null = null;
  let anchorLatLng: Leaflet.LatLng | null = null;
  let lastFrame = 0;

  const finish = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (active) {
      active = false;
      internal._moveEnd?.(true);
    }
  };

  const step = (now: number) => {
    rafId = null;
    if (!active || !cursorPoint || !anchorLatLng) return;

    const dt = lastFrame > 0 ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
    lastFrame = now;

    const diff = targetZoom - currentZoom;
    if (Math.abs(diff) < 0.0025 || prefersReducedMotion()) {
      currentZoom = targetZoom;
    } else {
      const alpha = 1 - Math.exp(-18 * dt);
      currentZoom += diff * alpha;
    }

    const viewHalf = map.getSize().divideBy(2);
    const offset = cursorPoint.subtract(viewHalf);
    const nextCenter = map.unproject(map.project(anchorLatLng, currentZoom).subtract(offset), currentZoom);

    if (internal._move) {
      internal._move(nextCenter, currentZoom, { pinch: true, round: false });
    } else {
      map.setView(nextCenter, currentZoom, { animate: false });
    }

    if (Math.abs(targetZoom - currentZoom) >= 0.0025) {
      rafId = requestAnimationFrame(step);
    } else {
      finish();
    }
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopPropagation();

    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 28;
    else if (event.deltaMode === 2) delta *= 400;
    if (!delta) return;

    const scale = event.ctrlKey ? 0.012 : 0.0038;
    const zoomDelta = Math.max(-1.2, Math.min(1.2, -delta * scale));

    if (!active) {
      internal._stop?.();
      currentZoom = map.getZoom();
      targetZoom = currentZoom;
      active = true;
      lastFrame = 0;
      internal._moveStart?.(true, false);
    }

    cursorPoint = map.mouseEventToContainerPoint(event);
    anchorLatLng = map.containerPointToLatLng(cursorPoint);
    targetZoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), targetZoom + zoomDelta));

    if (rafId === null) {
      rafId = requestAnimationFrame(step);
    }
  };

  const onDragStart = () => finish();

  container.addEventListener("wheel", onWheel, { passive: false });
  map.on("dragstart", onDragStart);

  return {
    cancel: finish,
    detach: () => {
      finish();
      container.removeEventListener("wheel", onWheel);
      map.off("dragstart", onDragStart);
    },
  };
}

function bridgePalette(metric: MapMetric, tone: Tone, darkSurface: boolean): { bg: string; ink: string; ring: string } {
  if (metric === "wait") {
    switch (tone) {
      case "clear":
        return { bg: "#10b981", ink: "#042f2e", ring: "rgba(16, 185, 129, 0.28)" };
      case "busy":
        return { bg: "#f59e0b", ink: "#451a03", ring: "rgba(245, 158, 11, 0.28)" };
      case "slow":
        return { bg: "#f43f5e", ink: "#ffffff", ring: "rgba(244, 63, 94, 0.3)" };
      default:
        return { bg: "#71717a", ink: "#ffffff", ring: "rgba(113, 113, 122, 0.26)" };
    }
  }
  if (metric === "chat") {
    return darkSurface
      ? { bg: "#a78bfa", ink: "#1e103d", ring: "rgba(167, 139, 250, 0.3)" }
      : { bg: "#7c3aed", ink: "#ffffff", ring: "rgba(124, 58, 237, 0.24)" };
  }
  return darkSurface
    ? { bg: "#7ba3ff", ink: "#081330", ring: "rgba(123, 163, 255, 0.3)" }
    : { bg: "#2b64f0", ink: "#ffffff", ring: "rgba(43, 100, 240, 0.24)" };
}

function bridgeSecondary(bridge: AdminMapBridge, metric: MapMetric): string {
  switch (metric) {
    case "used":
      return `${bridge.totalOpens.toLocaleString("en-US")} opens · ${bridge.chatMessages.toLocaleString("en-US")} chat`;
    case "opens":
      return `${bridge.opens.toLocaleString("en-US")} accounts · ${bridge.guestOpens.toLocaleString("en-US")} guests`;
    case "chat":
      return `${bridge.chatRiders.toLocaleString("en-US")} ${bridge.chatRiders === 1 ? "rider" : "riders"} · ${bridge.totalPeople.toLocaleString("en-US")} total`;
    case "saved":
      return `${bridge.alerts.toLocaleString("en-US")} alerts · ${bridge.alarms.toLocaleString("en-US")} alarms`;
    case "watching":
      return `${bridge.alerts.toLocaleString("en-US")} alerts · ${bridge.alarms.toLocaleString("en-US")} alarms`;
    case "wait":
      return `${bridge.totalPeople.toLocaleString("en-US")} riders · ${bridge.chatMessages.toLocaleString("en-US")} chat`;
  }
}

export function UsageMap({ data, now }: { data: AdminMapData; now: number }) {
  const [metric, setMetric] = useState<MapMetric>("used");
  const [showBridges, setShowBridges] = useState(true);
  const [showOrigins, setShowOrigins] = useState(true);
  const [baseMap, setBaseMap] = useState<BaseMapType>("map");
  const [selected, setSelected] = useState<Selected>(null);
  const [sideTab, setSideTab] = useState<SideTab>("bridges");
  const [dark, setDark] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const baseLayerGroupRef = useRef<Leaflet.LayerGroup | null>(null);
  const canvasRef = useRef<Leaflet.Canvas | null>(null);
  const originsLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const linesLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const bridgesLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const cancelWheelRef = useRef<(() => void) | null>(null);

  const bridgeByPort = useMemo(
    () => new Map(data.bridges.map((bridge) => [bridge.portNumber, bridge])),
    [data.bridges],
  );
  const originById = useMemo(
    () => new Map(data.origins.map((origin) => [origin.id, origin])),
    [data.origins],
  );
  const ranked = useMemo(() => rankedBridges(data.bridges, metric), [data.bridges, metric]);
  const areas = useMemo(() => originAreaSummary(data.origins), [data.origins]);
  const meta = metricMeta(metric);

  const activeBridgeCount = useMemo(
    () => data.bridges.filter((bridge) => bridge.totalPeople > 0 || bridge.totalOpens > 0 || bridge.chatMessages > 0).length,
    [data.bridges],
  );
  const totalOpens = useMemo(
    () => data.bridges.reduce((sum, bridge) => sum + bridge.totalOpens, 0),
    [data.bridges],
  );
  const totalChat = useMemo(
    () => data.bridges.reduce((sum, bridge) => sum + bridge.chatMessages, 0),
    [data.bridges],
  );
  const chattedBridgeCount = useMemo(
    () => data.bridges.filter((bridge) => bridge.chatMessages > 0).length,
    [data.bridges],
  );
  const originShare = data.totalAccounts > 0 ? Math.round((data.origins.length / data.totalAccounts) * 100) : 0;

  const selectedBridge = selected?.kind === "bridge" ? (bridgeByPort.get(selected.portNumber) ?? null) : null;
  const selectedOrigin = selected?.kind === "origin" ? (originById.get(selected.id) ?? null) : null;
  const darkSurface = dark || baseMap === "satellite";

  const fitBounds = useCallback((bounds: MapBounds, maxZoom = 12) => {
    const map = mapRef.current;
    if (!map) return;
    cancelWheelRef.current?.();
    map.fitBounds(bounds, {
      padding: [36, 36],
      maxZoom,
      animate: !prefersReducedMotion(),
      duration: 0.45,
    });
  }, []);

  const flyToPoint = useCallback((lat: number, lng: number, minZoom = 11) => {
    const map = mapRef.current;
    if (!map) return;
    cancelWheelRef.current?.();
    const zoom = Math.max(map.getZoom(), minZoom);
    if (prefersReducedMotion()) {
      map.setView([lat, lng], zoom, { animate: false });
    } else {
      map.flyTo([lat, lng], zoom, { duration: 0.55 });
    }
  }, []);

  const allPointsBounds = useCallback((): MapBounds => {
    const points = [
      ...data.origins.map((origin) => origin.location),
      ...rankedBridges(data.bridges, "used").map((bridge) => bridge.location),
    ];
    return boundsForPoints(points) ?? MAP_PRESET_BOUNDS.mexico;
  }, [data.bridges, data.origins]);

  const jumpPreset = useCallback(
    (preset: MapPresetId) => {
      haptic("selection");
      if (preset === "all") {
        fitBounds(allPointsBounds(), 11);
      } else if (preset === "origins") {
        const bounds = boundsForPoints(data.origins.map((origin) => origin.location));
        if (bounds) fitBounds(bounds, 12);
      } else {
        fitBounds(MAP_PRESET_BOUNDS[preset], preset === "rgv" ? 11 : 8);
      }
    },
    [allPointsBounds, data.origins, fitBounds],
  );

  // Watch light/dark theme changes so street map tiles and markers update live when ThemeSwitch is clicked.
  useEffect(() => {
    const sync = () => setDark(readDarkTheme());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  // Initialize Leaflet map once on the client.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;
    let detachWheel: (() => void) | null = null;

    void import("leaflet").then((mod) => {
      if (disposed) return;
      const L = mod.default ?? mod;
      leafletRef.current = L;

      const map = L.map(container, {
        zoomControl: false,
        scrollWheelZoom: false,
        attributionControl: true,
        minZoom: 2,
        maxZoom: 18,
        zoomSnap: 0,
        zoomDelta: 1,
        preferCanvas: true,
      });

      const baseLayerGroup = L.layerGroup().addTo(map);
      const canvas = L.canvas({ padding: 0.5, tolerance: 8 });
      const originsLayer = L.layerGroup().addTo(map);
      const linesLayer = L.layerGroup().addTo(map);
      const bridgesLayer = L.layerGroup().addTo(map);

      map.on("click", () => {
        setSelected(null);
      });

      const wheel = attachSmoothWheelZoom(map, container);
      detachWheel = wheel.detach;
      cancelWheelRef.current = wheel.cancel;

      mapRef.current = map;
      baseLayerGroupRef.current = baseLayerGroup;
      canvasRef.current = canvas;
      originsLayerRef.current = originsLayer;
      linesLayerRef.current = linesLayer;
      bridgesLayerRef.current = bridgesLayer;

      map.fitBounds(allPointsBounds(), { padding: [36, 36], maxZoom: 11, animate: false });

      requestAnimationFrame(() => {
        if (!disposed) map.invalidateSize({ animate: false });
      });

      resizeObserver = new ResizeObserver(() => {
        if (!disposed) map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(container);

      setMapReady(true);
    });

    return () => {
      disposed = true;
      cancelWheelRef.current = null;
      detachWheel?.();
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      baseLayerGroupRef.current = null;
      canvasRef.current = null;
      originsLayerRef.current = null;
      linesLayerRef.current = null;
      bridgesLayerRef.current = null;
      setMapReady(false);
    };
  }, [allPointsBounds]);

  // Swap basemap tiles cleanly between Light/Dark street map and Satellite imagery + labels.
  useEffect(() => {
    const L = leafletRef.current;
    const group = baseLayerGroupRef.current;
    if (!mapReady || !L || !group) return;

    group.clearLayers();
    if (baseMap === "satellite") {
      L.tileLayer(SATELLITE_TILES, {
        attribution: ESRI_ATTRIBUTION,
        maxNativeZoom: 17,
        maxZoom: 18,
        updateWhenZooming: false,
        keepBuffer: 4,
      }).addTo(group);
      L.tileLayer(SATELLITE_LABELS, {
        maxNativeZoom: 16,
        maxZoom: 18,
        opacity: 0.9,
        updateWhenZooming: false,
        keepBuffer: 4,
      }).addTo(group);
    } else {
      L.tileLayer(dark ? DARK_BASE_TILES : LIGHT_BASE_TILES, {
        attribution: ESRI_ATTRIBUTION,
        maxNativeZoom: 16,
        maxZoom: 18,
        updateWhenZooming: false,
        keepBuffer: 4,
      }).addTo(group);
      L.tileLayer(dark ? DARK_LABEL_TILES : LIGHT_LABEL_TILES, {
        maxNativeZoom: 16,
        maxZoom: 18,
        updateWhenZooming: false,
        keepBuffer: 4,
      }).addTo(group);
    }
  }, [mapReady, dark, baseMap]);

  // Render user origin points onto the canvas layer.
  useEffect(() => {
    const L = leafletRef.current;
    const layer = originsLayerRef.current;
    const renderer = canvasRef.current;
    if (!mapReady || !L || !layer || !renderer) return;

    layer.clearLayers();
    if (!showOrigins) return;

    const fill = darkSurface ? "#fb923c" : "#ea580c";
    const stroke = darkSurface ? "#14161c" : "#ffffff";
    const selectedStroke = darkSurface ? "#f1f2f4" : "#0f1115";

    for (const origin of data.origins) {
      const isSelected = selected?.kind === "origin" && selected.id === origin.id;
      const marker = L.circleMarker([origin.location.lat, origin.location.lng], {
        renderer,
        radius: isSelected ? 8 : 5,
        fillColor: fill,
        fillOpacity: isSelected ? 1 : 0.8,
        color: isSelected ? selectedStroke : stroke,
        weight: isSelected ? 2.5 : 1.5,
      });

      const areaText =
        origin.nearestCity && origin.nearestMiles !== null
          ? origin.nearestMiles <= 60
            ? `${origin.nearestCity} area (${origin.nearestMiles} mi)`
            : `${origin.nearestMiles.toLocaleString("en-US")} mi from ${origin.nearestCity}`
          : formatAccountLocation(origin.location);

      marker.bindTooltip(
        `<div style="min-width:120px">
          <div style="font-weight:600">${escapeHtml(origin.name)}</div>
          <div style="opacity:0.75;margin-top:2px">${escapeHtml(areaText)}</div>
          <div style="opacity:0.75;margin-top:2px">${origin.saved} saved · ${origin.opens} opens</div>
        </div>`,
        { direction: "top", offset: [0, -6] },
      );

      marker.on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        haptic("selection");
        setSelected({ kind: "origin", id: origin.id });
      });

      marker.addTo(layer);
    }
  }, [mapReady, showOrigins, data.origins, darkSurface, selected]);

  // Draw dashed connection lines from a selected user origin to their most-opened bridges.
  useEffect(() => {
    const L = leafletRef.current;
    const layer = linesLayerRef.current;
    if (!mapReady || !L || !layer) return;

    layer.clearLayers();
    if (!selectedOrigin) return;

    const color = darkSurface ? "#fb923c" : "#ea580c";
    for (const item of selectedOrigin.topBridges) {
      const bridge = bridgeByPort.get(item.portNumber);
      if (!bridge) continue;
      L.polyline(
        [
          [selectedOrigin.location.lat, selectedOrigin.location.lng],
          [bridge.location.lat, bridge.location.lng],
        ],
        {
          color,
          weight: 2,
          opacity: 0.78,
          dashArray: "5 6",
          interactive: false,
        },
      ).addTo(layer);
    }
  }, [mapReady, selectedOrigin, bridgeByPort, darkSurface]);

  // Render bridge bubbles for the active metric.
  useEffect(() => {
    const L = leafletRef.current;
    const layer = bridgesLayerRef.current;
    if (!mapReady || !L || !layer) return;

    layer.clearLayers();
    if (!showBridges) return;

    const maxValue = ranked.reduce((max, bridge) => Math.max(max, metricValue(bridge, metric) ?? 0), 0);
    const borderStroke = darkSurface ? "#0a0b0f" : "#ffffff";
    const selectedRing = darkSurface ? "#f1f2f4" : "#0f1115";

    const drawOrder = [...ranked].reverse();
    drawOrder.forEach((bridge, index) => {
      const value = metricValue(bridge, metric);
      if (value === null) return;
      const isSelected = selected?.kind === "bridge" && selected.portNumber === bridge.portNumber;
      const radius = bubbleRadius(value, maxValue, 11, 21);
      const size = radius * 2;
      const palette = bridgePalette(metric, bridge.waitTone, darkSurface);
      const fontSize = size >= 36 ? 11 : size >= 28 ? 10 : 9;
      const text = compactNumber(value, metric);

      const icon = L.divIcon({
        className: "",
        iconSize: [size, size],
        iconAnchor: [radius, radius],
        html: `<div class="admin-map-bubble" style="
          display:flex;
          align-items:center;
          justify-content:center;
          box-sizing:border-box;
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${palette.bg};
          color:${palette.ink};
          font-size:${fontSize}px;
          font-weight:700;
          line-height:1;
          font-variant-numeric:tabular-nums;
          user-select:none;
          border:${isSelected ? `2.5px solid ${selectedRing}` : `2px solid ${borderStroke}`};
          box-shadow:0 0 0 ${isSelected ? 5 : 3.5}px ${palette.ring}, 0 6px 14px -6px rgba(0,0,0,0.45);
        ">${escapeHtml(text)}</div>`,
      });

      const marker = L.marker([bridge.location.lat, bridge.location.lng], {
        icon,
        zIndexOffset: isSelected ? 2000 : index * 5,
      });

      const waitLine = bridge.waitMinutes !== null ? `${bridge.waitMinutes} min now` : "No wait data";
      marker.bindTooltip(
        `<div style="min-width:140px">
          <div style="font-weight:600">${escapeHtml(bridge.label)}</div>
          <div style="font-weight:600;margin-top:2px">${escapeHtml(formatMetricValue(value, metric))}</div>
          <div style="opacity:0.75;margin-top:2px">${escapeHtml(bridgeSecondary(bridge, metric))}</div>
          <div style="opacity:0.65;margin-top:2px">${escapeHtml(waitLine)}</div>
        </div>`,
        { direction: "top", offset: [0, -radius] },
      );

      marker.on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        haptic("selection");
        setSelected({ kind: "bridge", portNumber: bridge.portNumber });
      });

      marker.addTo(layer);
    });
  }, [mapReady, showBridges, ranked, metric, darkSurface, selected]);

  const maxRankedValue = ranked.length > 0 ? Math.max(1, metricValue(ranked[0], metric) ?? 1) : 1;
  const activeSwatch = metric === "chat" ? "bg-violet-500" : metric === "wait" ? "bg-emerald-500" : "bg-accent";
  const hasAnyPoint = data.origins.length > 0 || data.bridges.length > 0;

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Usage map</h2>
        <p className="mt-1 text-[13px] text-muted">
          Where riders came from originally and how each border crossing performs. Click any bubble or origin dot to inspect it.
        </p>
      </div>

      {/* Spatial summary strip */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-4">
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[12px] font-medium text-muted">Shared origins</dt>
          <dd className="mt-1.5 text-[26px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {data.origins.length.toLocaleString("en-US")}
          </dd>
          <p className="mt-1.5 text-[12px] text-muted tabular-nums">
            {originShare}% of {data.totalAccounts.toLocaleString("en-US")} accounts
          </p>
        </div>
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[12px] font-medium text-muted">Active bridges</dt>
          <dd className="mt-1.5 text-[26px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {activeBridgeCount.toLocaleString("en-US")}
          </dd>
          <p className="mt-1.5 text-[12px] text-muted tabular-nums">
            {data.bridges.length.toLocaleString("en-US")} mapped crossings
          </p>
        </div>
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[12px] font-medium text-muted">Bridge opens</dt>
          <dd className="mt-1.5 text-[26px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {totalOpens.toLocaleString("en-US")}
          </dd>
          <p className="mt-1.5 text-[12px] text-muted">Accounts and guests</p>
        </div>
        <div className="bg-surface px-4 py-3.5">
          <dt className="text-[12px] font-medium text-muted">Chat messages</dt>
          <dd className="mt-1.5 text-[26px] leading-none font-bold tracking-[-0.03em] tabular-nums">
            {totalChat.toLocaleString("en-US")}
          </dd>
          <p className="mt-1.5 text-[12px] text-muted tabular-nums">
            Across {chattedBridgeCount.toLocaleString("en-US")} {chattedBridgeCount === 1 ? "bridge" : "bridges"}
          </p>
        </div>
      </dl>

      {/* Metric selector + layer & region controls */}
      <div className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-3.5 sm:p-4">
        <div
          role="radiogroup"
          aria-label="Map metric"
          className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-surface-strong p-1"
        >
          {MAP_METRICS.map((option) => {
            const on = option.id === metric;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  if (on) return;
                  haptic("selection");
                  setMetric(option.id);
                  if (!showBridges) setShowBridges(true);
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center justify-center rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 sm:flex-1",
                  on ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground active:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <p className="px-1 text-[13px] text-muted">{meta.hint}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={showBridges}
              onClick={() => {
                haptic("selection");
                setShowBridges((value) => !value);
              }}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition-colors",
                showBridges
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-background text-muted hover:text-foreground",
              )}
            >
              <span className={cn("size-2 rounded-full", activeSwatch)} aria-hidden />
              <span>Bridges</span>
              <span className={cn("tabular-nums", showBridges ? "opacity-75" : "text-muted")}>
                {ranked.length.toLocaleString("en-US")}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={showOrigins}
              onClick={() => {
                haptic("selection");
                setShowOrigins((value) => !value);
              }}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition-colors",
                showOrigins
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-background text-muted hover:text-foreground",
              )}
            >
              <span className="size-2 rounded-full bg-orange-500" aria-hidden />
              <span>User origins</span>
              <span className={cn("tabular-nums", showOrigins ? "opacity-75" : "text-muted")}>
                {data.origins.length.toLocaleString("en-US")}
              </span>
            </button>
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                ["all", "Fit all"],
                ["rgv", "Rio Grande Valley"],
                ["mexico", "Mexican border"],
                ["canada", "Canadian border"],
                ["origins", "Origins"],
              ] as const
            ).map(([preset, label]) => {
              const disabled = preset === "origins" && data.origins.length === 0;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={disabled}
                  onClick={() => jumpPreset(preset)}
                  className="inline-flex h-8 shrink-0 items-center rounded-full border border-line bg-background px-2.5 text-[12px] font-medium text-muted transition-colors hover:text-foreground active:text-foreground disabled:opacity-40"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main map + inspector / ranked panel */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {/* Interactive map canvas */}
        <div className="admin-map relative h-[430px] min-w-0 overflow-hidden rounded-3xl border border-line bg-surface sm:h-[520px] lg:h-[580px]">
          <div
            ref={containerRef}
            className="h-full w-full"
            role="application"
            aria-label="Interactive border usage and user origin map"
          />

          {!mapReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-surface-strong/70">
              <p className="text-[13px] font-medium text-muted">Loading map…</p>
            </div>
          )}

          {mapReady && !hasAnyPoint && (
            <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center p-6">
              <p className="rounded-2xl border border-line bg-surface/90 px-4 py-3 text-[14px] text-muted backdrop-blur-md">
                No bridge activity or shared user locations yet.
              </p>
            </div>
          )}

          {/* Map / Satellite toggle + Zoom controls */}
          <div className="absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
            <div
              role="radiogroup"
              aria-label="Map style"
              className="flex rounded-full border border-line bg-surface/88 p-0.5 shadow-sm backdrop-blur-md"
            >
              {(
                [
                  ["map", "Map"],
                  ["satellite", "Satellite"],
                ] as const
              ).map(([type, label]) => {
                const active = baseMap === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      if (active) return;
                      haptic("selection");
                      setBaseMap(type);
                    }}
                    className={cn(
                      "h-8 rounded-full px-3 text-[12px] font-medium transition-colors",
                      active ? "bg-foreground text-background" : "text-muted hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface/88 shadow-sm backdrop-blur-md">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => {
                  cancelWheelRef.current?.();
                  mapRef.current?.zoomIn();
                }}
                className="flex size-10 items-center justify-center text-[18px] font-medium text-foreground transition-colors hover:bg-surface-strong active:bg-surface-strong"
              >
                +
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  cancelWheelRef.current?.();
                  mapRef.current?.zoomOut();
                }}
                className="flex size-10 items-center justify-center border-t border-line text-[18px] font-medium text-foreground transition-colors hover:bg-surface-strong active:bg-surface-strong"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Reset view"
                title="Fit all"
                onClick={() => jumpPreset("all")}
                className="flex size-10 items-center justify-center border-t border-line text-[11px] font-semibold text-muted transition-colors hover:bg-surface-strong hover:text-foreground"
              >
                Fit
              </button>
            </div>
          </div>

          {/* Floating legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-line bg-surface/88 px-3 py-2 text-[12px] text-muted shadow-sm backdrop-blur-md">
            {showBridges && metric === "wait" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-500" />
                  ≤15m
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-amber-500" />
                  16–45m
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-rose-500" />
                  &gt;45m
                </span>
              </>
            ) : (
              showBridges && (
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <span className={cn("size-2.5 rounded-full", activeSwatch)} />
                  {meta.label}
                </span>
              )
            )}
            {showOrigins && (
              <span className="inline-flex items-center gap-1.5 text-foreground">
                <span className="size-2 rounded-full bg-orange-500" />
                User origin
              </span>
            )}
          </div>
        </div>

        {/* Side panel: contextual inspector OR synchronized ranked list */}
        <aside className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-surface lg:h-[580px]">
          {selectedBridge ? (
            <BridgeInspector
              bridge={selectedBridge}
              origins={data.origins}
              now={now}
              onBack={() => setSelected(null)}
            />
          ) : selectedOrigin ? (
            <OriginInspector
              origin={selectedOrigin}
              now={now}
              bridgeByPort={bridgeByPort}
              onBack={() => setSelected(null)}
              onSelectBridge={(portNumber) => {
                const bridge = bridgeByPort.get(portNumber);
                if (!bridge) return;
                haptic("selection");
                setSelected({ kind: "bridge", portNumber });
                flyToPoint(bridge.location.lat, bridge.location.lng, 12);
              }}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="border-b border-line p-3">
                <div role="tablist" aria-label="Map panel view" className="flex gap-1 rounded-full bg-surface-strong p-1">
                  {(
                    [
                      ["bridges", `Bridges (${ranked.length.toLocaleString("en-US")})`],
                      ["origins", `Origins (${data.origins.length.toLocaleString("en-US")})`],
                    ] as const
                  ).map(([id, label]) => {
                    const active = sideTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          if (active) return;
                          haptic("selection");
                          setSideTab(id);
                        }}
                        className={cn(
                          "inline-flex h-8 min-w-0 flex-1 items-center justify-center rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                          active ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {sideTab === "bridges" ? (
                ranked.length === 0 ? (
                  <p className="p-4 text-[14px] text-muted">No bridges have data for {meta.label.toLowerCase()} yet.</p>
                ) : (
                  <ol className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
                    {ranked.map((bridge, index) => {
                      const value = metricValue(bridge, metric) ?? 0;
                      const share = Math.max(4, Math.round((value / maxRankedValue) * 100));
                      return (
                        <li key={bridge.portNumber}>
                          <button
                            type="button"
                            onClick={() => {
                              haptic("selection");
                              if (!showBridges) setShowBridges(true);
                              setSelected({ kind: "bridge", portNumber: bridge.portNumber });
                              flyToPoint(bridge.location.lat, bridge.location.lng, 12);
                            }}
                            className="flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-surface-strong/50 active:bg-surface-strong"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="min-w-0 truncate text-[14px] font-medium">
                                <span className="mr-1.5 text-[12px] text-muted tabular-nums">{index + 1}.</span>
                                {bridge.label}
                              </p>
                              <p className="shrink-0 text-[13px] font-semibold tabular-nums">
                                {formatMetricValue(value, metric)}
                              </p>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                              <div
                                className={cn(
                                  "h-full rounded-full",
                                  metric === "wait"
                                    ? TONE_DOT[bridge.waitTone]
                                    : metric === "chat"
                                      ? "bg-violet-500"
                                      : "bg-accent",
                                )}
                                style={{ width: `${share}%` }}
                              />
                            </div>
                            <p className="text-[12px] text-muted tabular-nums">{bridgeSecondary(bridge, metric)}</p>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )
              ) : data.origins.length === 0 ? (
                <p className="p-4 text-[14px] text-muted">No accounts have shared their location yet.</p>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                  <div className="border-b border-line px-4 py-3 text-[12px] text-muted">
                    {data.origins.length.toLocaleString("en-US")} accounts shared their location during onboarding.{" "}
                    {data.unplacedAccounts > 0
                      ? `${data.unplacedAccounts.toLocaleString("en-US")} picked bridges manually.`
                      : ""}
                  </div>

                  <div className="border-b border-line">
                    <p className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-[0.05em] text-muted uppercase">
                      By area
                    </p>
                    <ul className="divide-y divide-line">
                      {areas.map((area) => {
                        const share = Math.max(4, Math.round((area.count / data.origins.length) * 100));
                        return (
                          <li key={area.key}>
                            <button
                              type="button"
                              onClick={() => {
                                haptic("selection");
                                if (!showOrigins) setShowOrigins(true);
                                fitBounds(area.bounds, 12);
                              }}
                              className="flex w-full flex-col gap-1.5 px-4 py-2.5 text-left transition-colors hover:bg-surface-strong/50 active:bg-surface-strong"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <p className="min-w-0 truncate text-[14px] font-medium">{area.label}</p>
                                <p className="shrink-0 text-[13px] font-semibold tabular-nums">
                                  {area.count.toLocaleString("en-US")}
                                  <span className="ml-1.5 text-[12px] font-normal text-muted">
                                    {Math.round((area.count / data.origins.length) * 100)}%
                                  </span>
                                </p>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                                <div className="h-full rounded-full bg-orange-500" style={{ width: `${share}%` }} />
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div>
                    <p className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-[0.05em] text-muted uppercase">
                      Riders with shared location
                    </p>
                    <ul className="divide-y divide-line">
                      {data.origins.slice(0, 60).map((origin) => (
                        <li key={origin.id}>
                          <button
                            type="button"
                            onClick={() => {
                              haptic("selection");
                              if (!showOrigins) setShowOrigins(true);
                              setSelected({ kind: "origin", id: origin.id });
                              flyToPoint(origin.location.lat, origin.location.lng, 11);
                            }}
                            className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-strong/50 active:bg-surface-strong"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-medium">{origin.name}</p>
                              <p className="truncate text-[12px] text-muted">
                                {origin.nearestCity && origin.nearestMiles !== null
                                  ? `${origin.nearestCity} · ${origin.nearestMiles} mi`
                                  : formatAccountLocation(origin.location)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[12px] text-muted tabular-nums">
                              {origin.opens} opens
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {data.origins.length > 60 && (
                      <p className="px-4 py-3 text-[12px] text-muted">
                        All {data.origins.length.toLocaleString("en-US")} origins are plotted on the map; showing the 60 most active here.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {data.unplacedBridges > 0 && (
        <p className="text-[12px] text-muted">
          {data.unplacedBridges.toLocaleString("en-US")}{" "}
          {data.unplacedBridges === 1 ? "crossing" : "crossings"} with activity could not be placed because{" "}
          {data.unplacedBridges === 1 ? "it is" : "they are"} not in the current CBP feed.
        </p>
      )}
    </section>
  );
}

function BridgeInspector({
  bridge,
  origins,
  now,
  onBack,
}: {
  bridge: AdminMapBridge;
  origins: readonly AdminMapOrigin[];
  now: number;
  onBack: () => void;
}) {
  const nearby = useMemo(() => nearbyOriginCount(bridge, origins, 35), [bridge, origins]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
      <button
        type="button"
        onClick={() => {
          haptic("selection");
          onBack();
        }}
        className="-ml-1 inline-flex h-8 w-fit items-center gap-1 rounded-full px-2 text-[13px] font-medium text-muted hover:text-foreground"
      >
        ← Rankings
      </button>

      <div className="mt-2">
        <p className="text-[12px] font-medium text-muted">
          {bridge.city} · {bridge.region}
        </p>
        <h3 className="mt-0.5 text-[20px] leading-tight font-bold tracking-[-0.02em]">{bridge.title}</h3>
        <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-line bg-background px-3 py-1 text-[12px] font-medium">
          <span className={cn("size-2 rounded-full", TONE_DOT[bridge.waitTone])} aria-hidden />
          <span className="tabular-nums">
            {bridge.waitMinutes !== null ? `${bridge.waitMinutes} min wait now` : "No wait reading"}
          </span>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Riders</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.totalPeople.toLocaleString("en-US")}
          </dd>
          <p className="mt-1 text-[11px] text-muted tabular-nums">
            {bridge.people} accounts · {bridge.guestViewers} guests
          </p>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Opens</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.totalOpens.toLocaleString("en-US")}
          </dd>
          <p className="mt-1 text-[11px] text-muted tabular-nums">
            {bridge.opens} accounts · {bridge.guestOpens} guests
          </p>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Chat</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.chatMessages.toLocaleString("en-US")}
          </dd>
          <p className="mt-1 text-[11px] text-muted tabular-nums">
            {bridge.chatRiders} {bridge.chatRiders === 1 ? "rider" : "riders"}
            {bridge.lastChatAt ? ` · ${formatAgo(bridge.lastChatAt, now)}` : ""}
          </p>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Saved</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.saved.toLocaleString("en-US")}
          </dd>
          <p className="mt-1 text-[11px] text-muted">In wallets</p>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Wait alerts</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.alerts.toLocaleString("en-US")}
          </dd>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-[11px] font-medium text-muted">Alarms</dt>
          <dd className="mt-1 text-[20px] leading-none font-bold tabular-nums">
            {bridge.alarms.toLocaleString("en-US")}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-line bg-background px-3.5 py-3 text-[13px]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Origins within 35 mi</span>
          <span className="font-semibold tabular-nums">{nearby.toLocaleString("en-US")}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Port number</span>
          <span className="font-mono text-[12px]">{bridge.portNumber}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Coordinates</span>
          <a
            href={accountLocationUrl(bridge.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-right font-medium underline underline-offset-2"
          >
            {formatAccountLocation(bridge.location)}
          </a>
        </div>
      </div>
    </div>
  );
}

function OriginInspector({
  origin,
  now,
  bridgeByPort,
  onBack,
  onSelectBridge,
}: {
  origin: AdminMapOrigin;
  now: number;
  bridgeByPort: Map<string, AdminMapBridge>;
  onBack: () => void;
  onSelectBridge: (portNumber: string) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
      <button
        type="button"
        onClick={() => {
          haptic("selection");
          onBack();
        }}
        className="-ml-1 inline-flex h-8 w-fit items-center gap-1 rounded-full px-2 text-[13px] font-medium text-muted hover:text-foreground"
      >
        ← Back
      </button>

      <div className="mt-2">
        <p className="text-[12px] font-medium text-orange-600 dark:text-orange-400">User origin</p>
        <h3 className="mt-0.5 truncate text-[18px] font-bold tracking-[-0.02em]">{origin.name}</h3>
        <p className="truncate text-[13px] text-muted">{origin.email}</p>
      </div>

      <div className="mt-3 flex flex-col gap-1.5 rounded-2xl border border-line bg-background px-3.5 py-3 text-[13px]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Origin point</span>
          <a
            href={accountLocationUrl(origin.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-right font-medium underline underline-offset-2 tabular-nums"
          >
            {formatAccountLocation(origin.location)}
          </a>
        </div>
        {origin.nearestCity && origin.nearestMiles !== null && (
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-muted">Nearest crossing</span>
            <span className="font-medium tabular-nums">
              {origin.nearestCity} ({origin.nearestMiles} mi)
            </span>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Found us</span>
          <span className="font-medium">{origin.sourceLabel}</span>
        </div>
        {origin.campaignName && (
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-muted">Campaign</span>
            <span className="font-medium">{origin.campaignName}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Joined</span>
          <span className="tabular-nums" title={formatMoment(origin.joinedAt, now)}>
            {formatAgo(origin.joinedAt, now)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-muted">Last active</span>
          <span className="tabular-nums" title={formatMoment(origin.lastActive, now)}>
            {origin.lastActive ? formatAgo(origin.lastActive, now) : "Never"}
          </span>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {(
          [
            ["Days", origin.days],
            ["Saved", origin.saved],
            ["Opens", origin.opens],
            ["Alerts", origin.alerts],
            ["Alarms", origin.alarms],
            ["Questions", origin.questions],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="bg-surface px-2.5 py-2">
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="mt-0.5 text-[16px] font-bold tabular-nums">{value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <p className="text-[12px] font-medium text-muted">Most-opened bridges</p>
        {origin.topBridges.length === 0 ? (
          <p className="mt-1 text-[13px] text-muted">No crossing opened yet.</p>
        ) : (
          <ul className="mt-1.5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-background">
            {origin.topBridges.map((bridge) => {
              const onMap = bridgeByPort.has(bridge.portNumber);
              return (
                <li key={bridge.portNumber}>
                  <button
                    type="button"
                    disabled={!onMap}
                    onClick={() => onSelectBridge(bridge.portNumber)}
                    className="flex w-full items-baseline justify-between gap-2 px-3 py-2 text-left text-[13px] transition-colors hover:bg-surface-strong/60 disabled:opacity-60"
                  >
                    <span className="min-w-0 truncate font-medium">{bridge.label}</span>
                    <span className="shrink-0 text-muted tabular-nums">
                      {bridge.opens} {bridge.opens === 1 ? "open" : "opens"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
