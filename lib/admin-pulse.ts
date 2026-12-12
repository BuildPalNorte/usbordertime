import type { FunnelStep } from "@/lib/admin-insights";
import type { AdminChatBridge, AdminCrossing } from "@/lib/admin-usage";
import type { PortWaitTime } from "@/lib/border-wait-times";
import type { FeedKind } from "@/lib/camera-feeds";
import { defaultMode, portName, readLane, type Tone } from "@/lib/ports";

/** Client-safe pure helpers for the redesigned admin command center. No server imports here. */

export type LivePortRow = {
  portNumber: string;
  title: string;
  city: string;
  region: "Mexican border" | "Canadian border";
  waitMinutes: number;
  tone: Tone;
  lanesOpen: number | null;
  maxLanes: number | null;
  saved: number;
  watching: number;
  chatMessages: number;
};

export type LiveBorderSummary = {
  totalPorts: number;
  clear: number;
  busy: number;
  slow: number;
  closed: number;
  unknown: number;
  busiest: LivePortRow[];
};

/**
 * Summarizes the live CBP snapshot right now: how many crossings are clear, moderate, or heavy,
 * plus the most congested crossings enriched with rider demand (saved, alerts/alarms, chat).
 */
export function summarizeLiveBorder(
  ports: readonly PortWaitTime[],
  crossings: readonly AdminCrossing[],
  chat: readonly AdminChatBridge[],
  limit = 6,
): LiveBorderSummary {
  const crossingByPort = new Map(crossings.map((row) => [row.portNumber, row]));
  const chatByPort = new Map(chat.map((row) => [row.portNumber, row.total]));

  let clear = 0;
  let busy = 0;
  let slow = 0;
  let closed = 0;
  let unknown = 0;
  const active: LivePortRow[] = [];

  for (const port of ports) {
    const reading = readLane(port, defaultMode(port));
    if (reading.tone === "clear") clear += 1;
    else if (reading.tone === "busy") busy += 1;
    else if (reading.tone === "slow") slow += 1;
    else if (reading.tone === "closed") closed += 1;
    else unknown += 1;

    if (reading.minutes === null) continue;
    const name = portName(port);
    const crossing = crossingByPort.get(port.portNumber);
    const region = port.border.toLowerCase().includes("canad") ? "Canadian border" : "Mexican border";

    active.push({
      portNumber: port.portNumber,
      title: name.title,
      city: name.city,
      region,
      waitMinutes: reading.minutes,
      tone: reading.tone,
      lanesOpen: reading.lanesOpen,
      maxLanes: reading.maxLanes,
      saved: crossing?.saved ?? 0,
      watching: (crossing?.alerts ?? 0) + (crossing?.alarms ?? 0),
      chatMessages: chatByPort.get(port.portNumber) ?? 0,
    });
  }

  active.sort(
    (a, b) =>
      b.waitMinutes - a.waitMinutes ||
      b.watching - a.watching ||
      b.saved - a.saved ||
      a.title.localeCompare(b.title),
  );

  return {
    totalPorts: ports.length,
    clear,
    busy,
    slow,
    closed,
    unknown,
    busiest: active.slice(0, limit),
  };
}

export type CameraDirectoryItem = {
  id: string;
  label: string;
  groupId: string;
  groupName: string;
  border: "Mexico" | "Canada" | "Other";
  provider: string;
  pageUrl: string | null;
  kind: FeedKind | null;
  src: string;
  source: "saved" | "fallback";
};

export type CameraBorderFilter = "all" | "Mexico" | "Canada";
export type CameraKindFilter = "all" | "hls" | "image" | "embed" | "saved";

export type CameraStats = {
  total: number;
  liveHls: number;
  snapshots: number;
  embeds: number;
  saved: number;
  fallback: number;
  groups: number;
};

export function summarizeCameras(items: readonly CameraDirectoryItem[]): CameraStats {
  let liveHls = 0;
  let snapshots = 0;
  let embeds = 0;
  let saved = 0;
  let fallback = 0;
  const groups = new Set<string>();

  for (const item of items) {
    groups.add(item.groupId);
    if (item.kind === "hls") liveHls += 1;
    else if (item.kind === "image") snapshots += 1;
    else if (item.kind === "embed") embeds += 1;
    if (item.source === "saved") saved += 1;
    else fallback += 1;
  }

  return {
    total: items.length,
    liveHls,
    snapshots,
    embeds,
    saved,
    fallback,
    groups: groups.size,
  };
}

export function filterCameraItems(
  items: readonly CameraDirectoryItem[],
  query: string,
  border: CameraBorderFilter,
  kind: CameraKindFilter,
): CameraDirectoryItem[] {
  const needle = query.trim().toLowerCase();
  return items.filter((item) => {
    if (border !== "all" && item.border !== border) return false;
    if (kind === "saved" && item.source !== "saved") return false;
    if (kind !== "all" && kind !== "saved" && item.kind !== kind) return false;
    if (!needle) return true;
    return (
      item.label.toLowerCase().includes(needle) ||
      item.groupName.toLowerCase().includes(needle) ||
      item.provider.toLowerCase().includes(needle) ||
      item.src.toLowerCase().includes(needle)
    );
  });
}

/** Safe percentage conversion from campaign link opens to signed-in accounts. */
export function campaignConversionRate(users: number, opened: number): number | null {
  if (opened <= 0) return null;
  return Math.min(1, Math.max(0, users / opened));
}

export type FunnelRow = FunnelStep & {
  /** Conversion relative to the previous step, or null for the first step / zero denominator. */
  fromPrevious: number | null;
};

export function funnelWithStepRates(steps: readonly FunnelStep[]): FunnelRow[] {
  return steps.map((step, index) => {
    if (index === 0) return { ...step, fromPrevious: null };
    const prev = steps[index - 1].count;
    return {
      ...step,
      fromPrevious: prev > 0 ? Math.min(1, step.count / prev) : null,
    };
  });
}
