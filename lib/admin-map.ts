import type { GeoPoint } from "@/lib/port-locations";
import { haversineMiles } from "@/lib/port-locations";
import type { Tone } from "@/lib/ports";

/** Client-safe. Pure types and spatial analytics helpers for the admin Usage Map. */

export type MapMetric = "used" | "opens" | "chat" | "saved" | "watching" | "wait";

export type MapMetricMeta = {
  id: MapMetric;
  label: string;
  shortLabel: string;
  unitOne: string;
  unitMany: string;
  hint: string;
};

export const MAP_METRICS: readonly MapMetricMeta[] = [
  {
    id: "used",
    label: "Most used",
    shortLabel: "Used",
    unitOne: "rider",
    unitMany: "riders",
    hint: "Accounts and guests who saved, watched, opened, or chatted at each bridge.",
  },
  {
    id: "opens",
    label: "Most opened",
    shortLabel: "Opens",
    unitOne: "open",
    unitMany: "opens",
    hint: "Total crossing detail opens from signed-in accounts and guests.",
  },
  {
    id: "chat",
    label: "Most chatted",
    shortLabel: "Chat",
    unitOne: "message",
    unitMany: "messages",
    hint: "Check-in chat messages sent at each bridge across all days.",
  },
  {
    id: "saved",
    label: "Most saved",
    shortLabel: "Saved",
    unitOne: "account",
    unitMany: "accounts",
    hint: "Signed-in accounts keeping each bridge saved in their wallet.",
  },
  {
    id: "watching",
    label: "Alerts & alarms",
    shortLabel: "Alerts",
    unitOne: "watcher",
    unitMany: "watchers",
    hint: "Wait alerts and scheduled alarms set on each bridge.",
  },
  {
    id: "wait",
    label: "Live wait",
    shortLabel: "Wait",
    unitOne: "min",
    unitMany: "min",
    hint: "Current CBP wait time right now for each bridge's main lane.",
  },
];

export function metricMeta(metric: MapMetric): MapMetricMeta {
  return MAP_METRICS.find((entry) => entry.id === metric) ?? MAP_METRICS[0];
}

export type AdminMapBridge = {
  portNumber: string;
  label: string;
  title: string;
  city: string;
  region: "Mexican border" | "Canadian border";
  location: GeoPoint;
  /** Distinct signed-in accounts touching this crossing. */
  people: number;
  /** Distinct guest browsers that opened this crossing. */
  guestViewers: number;
  /** Combined reach: accounts + guest viewers (or chat riders if higher). */
  totalPeople: number;
  opens: number;
  guestOpens: number;
  totalOpens: number;
  saved: number;
  alerts: number;
  alarms: number;
  watching: number;
  chatMessages: number;
  chatRiders: number;
  lastChatAt: string | null;
  waitMinutes: number | null;
  waitTone: Tone;
};

export type AdminMapOrigin = {
  id: string;
  name: string;
  email: string;
  location: GeoPoint;
  joinedAt: string;
  lastActive: string | null;
  sourceLabel: string;
  campaignName: string | null;
  saved: number;
  opens: number;
  alerts: number;
  alarms: number;
  days: number;
  questions: number;
  depth: number;
  topBridges: { portNumber: string; label: string; opens: number }[];
  nearestCity: string | null;
  nearestMiles: number | null;
};

export type AdminMapData = {
  bridges: AdminMapBridge[];
  origins: AdminMapOrigin[];
  totalAccounts: number;
  unplacedAccounts: number;
  unplacedBridges: number;
};

export type MapBounds = [[number, number], [number, number]];

export type MapPresetId = "all" | "rgv" | "mexico" | "canada" | "origins";

export const MAP_PRESET_BOUNDS: Record<"rgv" | "mexico" | "canada", MapBounds> = {
  rgv: [
    [25.72, -98.58],
    [26.35, -97.25],
  ],
  mexico: [
    [25.3, -117.35],
    [32.95, -97.1],
  ],
  canada: [
    [41.8, -123.5],
    [49.4, -66.8],
  ],
};

/** Numeric value driving bubble size, label, and ranking for one bridge under a metric. */
export function metricValue(bridge: AdminMapBridge, metric: MapMetric): number | null {
  switch (metric) {
    case "used":
      return bridge.totalPeople;
    case "opens":
      return bridge.totalOpens;
    case "chat":
      return bridge.chatMessages;
    case "saved":
      return bridge.saved;
    case "watching":
      return bridge.watching;
    case "wait":
      return bridge.waitMinutes;
  }
}

export function formatMetricValue(value: number, metric: MapMetric): string {
  const meta = metricMeta(metric);
  if (metric === "wait") return `${value.toLocaleString("en-US")} min`;
  return `${value.toLocaleString("en-US")} ${value === 1 ? meta.unitOne : meta.unitMany}`;
}

/**
 * Bridges with a relevant reading for the chosen metric, highest first.
 * For `wait`, 0 min (no delay) is included; only null readings are skipped.
 */
export function rankedBridges(bridges: readonly AdminMapBridge[], metric: MapMetric): AdminMapBridge[] {
  const filtered = bridges.filter((bridge) => {
    const value = metricValue(bridge, metric);
    if (value === null) return false;
    return metric === "wait" ? true : value > 0;
  });

  return filtered.sort((a, b) => {
    const va = metricValue(a, metric) ?? -1;
    const vb = metricValue(b, metric) ?? -1;
    return (
      vb - va ||
      b.totalPeople - a.totalPeople ||
      b.totalOpens - a.totalOpens ||
      b.chatMessages - a.chatMessages ||
      a.label.localeCompare(b.label)
    );
  });
}

/**
 * When multiple crossings in the same city fall back to the exact same city point,
 * fan them out in a tiny deterministic ring (~0.5 mi) so every bubble stays clickable.
 */
export function spreadOverlappingBridges(bridges: readonly AdminMapBridge[]): AdminMapBridge[] {
  const groups = new Map<string, number[]>();
  bridges.forEach((bridge, index) => {
    const key = `${bridge.location.lat.toFixed(4)},${bridge.location.lng.toFixed(4)}`;
    const list = groups.get(key);
    if (list) list.push(index);
    else groups.set(key, [index]);
  });

  const copy = bridges.map((bridge) => ({ ...bridge, location: { ...bridge.location } }));
  for (const indices of groups.values()) {
    if (indices.length <= 1) continue;
    const sorted = [...indices].sort((a, b) => copy[a].portNumber.localeCompare(copy[b].portNumber));
    const step = (Math.PI * 2) / sorted.length;
    sorted.forEach((index, slot) => {
      const angle = step * slot - Math.PI / 2;
      copy[index].location = {
        lat: copy[index].location.lat + Math.sin(angle) * 0.0075,
        lng: copy[index].location.lng + Math.cos(angle) * 0.0085,
      };
    });
  }
  return copy;
}

/** Radius in pixels using square-root scaling so both small and huge bridges remain legible. */
export function bubbleRadius(value: number, maxValue: number, minPx = 10, maxPx = 26): number {
  if (maxValue <= 0 || value <= 0) return minPx;
  const ratio = Math.sqrt(Math.min(1, value / maxValue));
  return Math.round(minPx + ratio * (maxPx - minPx));
}

export type OriginArea = {
  key: string;
  label: string;
  count: number;
  kind: "border" | "inland";
  bounds: MapBounds;
  /** Average coordinates for quick focus. */
  center: GeoPoint;
};

/** Distance in miles from a border city to still count as that border metro area. */
const BORDER_AREA_RADIUS_MILES = 60;

/**
 * Groups shared user origins by nearest border area (within 60 miles) or "Farther from border",
 * busiest first, with bounding boxes so clicking a group zooms the map directly to those users.
 */
export function originAreaSummary(origins: readonly AdminMapOrigin[]): OriginArea[] {
  const buckets = new Map<string, { label: string; kind: "border" | "inland"; points: GeoPoint[] }>();

  for (const origin of origins) {
    const nearBorder = origin.nearestCity !== null && origin.nearestMiles !== null && origin.nearestMiles <= BORDER_AREA_RADIUS_MILES;
    const key = nearBorder ? `city:${origin.nearestCity!.toLowerCase()}` : "inland";
    const label = nearBorder ? `${origin.nearestCity} area` : "Farther from border";
    const kind = nearBorder ? "border" : "inland";
    const entry = buckets.get(key) ?? { label, kind, points: [] };
    entry.points.push(origin.location);
    buckets.set(key, entry);
  }

  return [...buckets.entries()]
    .map(([key, bucket]) => {
      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;
      let sumLat = 0;
      let sumLng = 0;
      for (const point of bucket.points) {
        if (point.lat < minLat) minLat = point.lat;
        if (point.lat > maxLat) maxLat = point.lat;
        if (point.lng < minLng) minLng = point.lng;
        if (point.lng > maxLng) maxLng = point.lng;
        sumLat += point.lat;
        sumLng += point.lng;
      }
      const pad = bucket.points.length === 1 ? 0.15 : 0.05;
      return {
        key,
        label: bucket.label,
        count: bucket.points.length,
        kind: bucket.kind,
        bounds: [
          [minLat - pad, minLng - pad],
          [maxLat + pad, maxLng + pad],
        ] as MapBounds,
        center: {
          lat: sumLat / bucket.points.length,
          lng: sumLng / bucket.points.length,
        },
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** How many users originally shared a location within `radiusMiles` of this bridge. */
export function nearbyOriginCount(
  bridge: Pick<AdminMapBridge, "location">,
  origins: readonly Pick<AdminMapOrigin, "location">[],
  radiusMiles = 35,
): number {
  let count = 0;
  for (const origin of origins) {
    if (haversineMiles(bridge.location, origin.location) <= radiusMiles) count += 1;
  }
  return count;
}

/** Computes a bounding box containing all given points, or null when empty. */
export function boundsForPoints(points: readonly GeoPoint[]): MapBounds | null {
  if (points.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const point of points) {
    if (point.lat < minLat) minLat = point.lat;
    if (point.lat > maxLat) maxLat = point.lat;
    if (point.lng < minLng) minLng = point.lng;
    if (point.lng > maxLng) maxLng = point.lng;
  }
  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;
  const latPad = latSpan < 0.05 ? 0.15 : latSpan * 0.08;
  const lngPad = lngSpan < 0.05 ? 0.18 : lngSpan * 0.08;
  return [
    [Math.max(-85, minLat - latPad), Math.max(-180, minLng - lngPad)],
    [Math.min(85, maxLat + latPad), Math.min(180, maxLng + lngPad)],
  ];
}
