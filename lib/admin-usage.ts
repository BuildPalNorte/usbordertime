import type { UsageKind } from "@/lib/usage";

/** Client-safe types and pure helpers for the admin Usage panel. No server imports here. */

export type AdminUsageTotals = {
  active: number;
  byKind: Record<UsageKind, number>;
};

export type AdminCity = {
  city: string;
  region: "Mexican border" | "Canadian border";
  accounts: number;
  saved: number;
};

export type AdminCities = {
  accounts: number;
  saved: number;
  unplaced: number;
  regions: { region: AdminCity["region"]; accounts: number; saved: number }[];
  cities: AdminCity[];
};

export type AdminCrossing = {
  portNumber: string;
  label: string;
  saved: number;
  alerts: number;
  alarms: number;
  people: number;
  viewers: number;
  opens: number;
  guestViewers: number;
  guestOpens: number;
  waitMinutes: number | null;
};

export type AdminChatMessage = {
  id: string;
  portNumber: string;
  name: string;
  email: string;
  message: string | null;
  hasPhoto: boolean;
  at: string;
  hidden: boolean;
  reactions: number;
  reports: number;
  replyTo: string | null;
};

export type AdminChatBridge = {
  portNumber: string;
  label: string;
  total: number;
  riders: number;
  lastAt: string;
  messages: AdminChatMessage[];
};

export type AdminExchangeSummary = {
  conversions: number;
  people: number;
  last7: number;
  medianUsd: number;
  maxUsd: number;
  fromUsd: number;
  fromMxn: number;
};

export const CROSSING_SORTS = [
  { id: "people", label: "People" },
  { id: "opens", label: "Opens" },
  { id: "saved", label: "Saved" },
  { id: "watching", label: "Alerts" },
  { id: "wait", label: "Wait" },
] as const;

export type CrossingSort = (typeof CROSSING_SORTS)[number]["id"];

export type ChatFilter = "all" | "photos" | "flagged";

export type RegionFilter = "all" | AdminCity["region"];

export function crossingMetricValue(crossing: AdminCrossing, sort: CrossingSort): number | null {
  switch (sort) {
    case "people":
      return crossing.people + crossing.guestViewers;
    case "opens":
      return crossing.opens + crossing.guestOpens;
    case "saved":
      return crossing.saved;
    case "watching":
      return crossing.alerts + crossing.alarms;
    case "wait":
      return crossing.waitMinutes;
  }
}

export function filterAndSortCrossings(
  crossings: readonly AdminCrossing[],
  query: string,
  sort: CrossingSort,
): AdminCrossing[] {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? crossings.filter(
        (crossing) =>
          crossing.label.toLowerCase().includes(needle) || crossing.portNumber.toLowerCase().includes(needle),
      )
    : [...crossings];

  return filtered.sort((a, b) => {
    const av = crossingMetricValue(a, sort);
    const bv = crossingMetricValue(b, sort);
    if (av === null && bv === null) return a.label.localeCompare(b.label);
    if (av === null) return 1;
    if (bv === null) return -1;
    return (
      bv - av ||
      b.people + b.guestViewers - (a.people + a.guestViewers) ||
      b.opens + b.guestOpens - (a.opens + a.guestOpens) ||
      a.label.localeCompare(b.label)
    );
  });
}

export function splitCrossingLabel(label: string): { title: string; subtitle: string | null } {
  const index = label.indexOf(" · ");
  if (index === -1) return { title: label, subtitle: null };
  return {
    title: label.slice(0, index),
    subtitle: label.slice(index + 3) || null,
  };
}

export function filterChatBridges(bridges: readonly AdminChatBridge[], filter: ChatFilter): AdminChatBridge[] {
  if (filter === "all") return [...bridges];
  return bridges.flatMap((bridge) => {
    const messages = bridge.messages.filter((message) =>
      filter === "photos" ? message.hasPhoto : message.hidden || message.reports > 0,
    );
    if (messages.length === 0) return [];
    return [
      {
        ...bridge,
        total: messages.length,
        riders: new Set(messages.map((message) => message.email)).size,
        lastAt: messages[0].at,
        messages,
      },
    ];
  });
}

export type UsageSummary = {
  totalActions: number;
  totalOpens: number;
  accountOpens: number;
  guestOpens: number;
  chatMessages: number;
  chatRiders: number;
  chatPhotos: number;
  chatFlagged: number;
};

export function summarizeUsage({
  crossings,
  chat,
  usage,
}: {
  crossings: readonly AdminCrossing[];
  chat: readonly AdminChatBridge[];
  usage: AdminUsageTotals;
}): UsageSummary {
  const totalActions = Object.values(usage.byKind).reduce((sum, value) => sum + value, 0);
  let accountOpens = 0;
  let guestOpens = 0;
  for (const crossing of crossings) {
    accountOpens += crossing.opens;
    guestOpens += crossing.guestOpens;
  }

  let chatMessages = 0;
  let chatPhotos = 0;
  let chatFlagged = 0;
  const riderEmails = new Set<string>();
  for (const bridge of chat) {
    chatMessages += bridge.total;
    for (const message of bridge.messages) {
      riderEmails.add(message.email);
      if (message.hasPhoto) chatPhotos += 1;
      if (message.hidden || message.reports > 0) chatFlagged += 1;
    }
  }

  return {
    totalActions,
    totalOpens: accountOpens + guestOpens,
    accountOpens,
    guestOpens,
    chatMessages,
    chatRiders: riderEmails.size,
    chatPhotos,
    chatFlagged,
  };
}
