import { getAuth } from "@/lib/auth/server";
import { applyGuestGrowth, buildInsights, type Insights, type RawFacts } from "@/lib/admin-insights";
import {
  spreadOverlappingBridges,
  type AdminMapBridge,
  type AdminMapData,
  type AdminMapOrigin,
} from "@/lib/admin-map";
import type {
  AdminChatBridge,
  AdminCities,
  AdminCity,
  AdminCrossing,
  AdminUsageTotals,
} from "@/lib/admin-usage";
import {
  summarizeLiveBorder,
  type CameraDirectoryItem,
  type LiveBorderSummary,
} from "@/lib/admin-pulse";
import { listAnnouncements } from "@/lib/announcement.server";
import type { Announcement } from "@/lib/announcement";
import { listCampaigns } from "@/lib/campaign.server";
import type { Campaign } from "@/lib/campaign";
import { getBorderWaitTimes } from "@/lib/border-wait-times";
import { FEED_GROUPS, type FeedKind } from "@/lib/camera-feeds";
import { defaultMode, laneFor, listedCameras, portName, readLane, REPEATED_PORT } from "@/lib/ports";
import { crossingLocation, geoPointFrom, nearestBorderCity } from "@/lib/port-locations";
import { ensureProfile, ensureProfileColumns } from "@/lib/profile";
import { REFERRAL_LABEL } from "@/lib/referral";
import { centralDay } from "@/lib/admin-time";
import { recentOpenRange, type AppOpens } from "@/lib/app-opens";
import { USAGE_KINDS, type UsageKind } from "@/lib/usage";
import { readAppOpens, readUsageTotals, type UsageTotals } from "@/lib/usage.server";
import type { PortWaitTime } from "@/lib/border-wait-times";
import { database } from "@/lib/db.server";
import { ANALYTICS_EXCLUDED_EMAILS, isExcludedFromAnalytics } from "@/lib/analytics";
import { readExchangeSummary, type ExchangeSummary } from "@/lib/exchange-use.server";
import { readAdminChat, type AdminChatMessage } from "@/lib/check-in.server";
import { readPortViews } from "@/lib/port-view.server";
import { readGuestPortViews, type GuestPortViews } from "@/lib/guest-activity.server";
import { readArrivals, readGuestDays, type Arrivals } from "@/lib/visitor.server";
import { listAdminBusinesses } from "@/lib/business.server";
import type { AdminBusinessSummary } from "@/lib/business";
import { headers } from "next/headers";

/**
 * Google account emails that can open `/admin`, from `ADMIN_EMAILS` (comma-separated).
 * Read it here. A computed `process.env[name]` is empty in the production bundle.
 * An empty value lets nobody in. Do not import this module from a client component.
 */
function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw.split(",").flatMap((entry) => {
    const email = entry.trim();
    return email ? [email] : [];
  });
}

/**
 * A safety ceiling, not a display size. Every figure on the page (funnel, sources, growth, crossings)
 * is built from these rows, so a low number silently skews all of them. The list pages itself in the browser.
 */
const ACCOUNT_LIMIT = 10_000;
const CROSSING_LIMIT = 80;

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const needle = email.trim().toLowerCase();
  if (!needle) return false;
  return adminEmails().some((entry) => entry.toLowerCase() === needle);
}

export type AdminViewer = { name: string; email: string };

export type AdminStat = { label: string; value: number; detail: string };

export type AdminCamera = {
  name: string;
  alias: string;
  src: string;
  source: "saved" | "fallback";
};

/** One public camera from `camera_feed`, or the address in `lib/camera-feeds.ts` when no row exists. */
export type AdminFeed = {
  id: string;
  label: string;
  kind: FeedKind | null;
  src: string;
  source: "saved" | "fallback";
};

export type AdminFeedGroup = {
  id: string;
  name: string;
  detail: string;
  feeds: AdminFeed[];
};

export type { AdminChatBridge, AdminCities, AdminCity, AdminCrossing, AdminUsageTotals };

export type AdminData = {
  insights: Insights;
  crossings: AdminCrossing[];
  stats: AdminStat[];
  accountTotal: number;
  usage: AdminUsageTotals;
  cities: AdminCities;
  cameras: AdminCamera[];
  feedGroups: AdminFeedGroup[];
  cameraDirectory: CameraDirectoryItem[];
  feed: { fetchedAt: string; ports: number } | null;
  liveBorder: LiveBorderSummary | null;
  deviceCount: number;
  alertSummary: { total: number; below: number };
  scheduleSummary: { total: number; enabled: number };
  announcements: Announcement[];
  /** Campaign links and how many accounts and browsers each one brought. */
  campaigns: Campaign[];
  /** Local business waitlist and active partners. */
  businesses: AdminBusinessSummary[];
  /** Browsers that opened the sign-in screen, or null when the table could not be read. */
  arrivals: Arrivals | null;
  /** App opens in the last 7 Central days, or null when that read failed. */
  opens: AppOpens | null;
  exchange: ExchangeSummary | null;
  /** Display name for every crossing in the feed, by port number. */
  portLabels: Record<string, string>;
  chat: AdminChatBridge[];
  map: AdminMapData;
  problem: boolean;
};

export type AdminOpen =
  | { kind: "anonymous" }
  | { kind: "denied" }
  | { kind: "ready"; viewer: AdminViewer; data: AdminData };


function asCount(value: unknown): number {
  const count = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(count) ? count : 0;
}

function iso(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
}

function missingTable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if ("code" in error && error.code === "42P01") return true;
  const message = "message" in error && typeof error.message === "string" ? error.message : "";
  return /relation ["']?\w+["']? does not exist/i.test(message);
}

/** Session plus the allowlist. Anonymous and denied never receive the figures. */
export async function openAdmin(): Promise<AdminOpen> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user?.id || !user.email) return { kind: "anonymous" };
  if (!isAdminEmail(user.email)) return { kind: "denied" };

  const viewer = { name: user.name?.trim() || user.email, email: user.email };
  try {
    await ensureProfile({
      id: user.id,
      email: user.email,
      name: viewer.name,
      image: user.image ?? null,
    });
  } catch (error) {
    console.error("admin profile", error);
  }

  return { kind: "ready", viewer, data: await readDashboard() };
}

async function readDashboard(): Promise<AdminData> {
  const sql = database();
  const now = new Date();
  const opensRange = recentOpenRange(centralDay(now), 7);
  let problem = false;

  const mark = (error: unknown, quietWhenMissing: boolean) => {
    if (quietWhenMissing && missingTable(error)) return;
    console.error("admin dashboard", error);
    problem = true;
  };

  await ensureProfileColumns().catch((error: unknown) => {
    mark(error, false);
  });

  // The people who run the app are left out of every total.
  const excluded = ANALYTICS_EXCLUDED_EMAILS.map((email) => email.trim().toLowerCase());
  const accountsQuery = sql`
    select count(*)::int as count from profile where lower(email) <> all(${excluded})
  `;
  const alertTotalsQuery = sql`
    select
      count(*)::int as alerts,
      count(*) filter (where below)::int as below
    from wait_alert
    where user_id not in (select id from profile where lower(email) = any(${excluded}))
  `;
  const devicesQuery = sql`
    select count(*)::int as count from push_subscription
    where user_id not in (select id from profile where lower(email) = any(${excluded}))
  `;
  const schedulesQuery = sql`
    select
      count(*)::int as total,
      count(*) filter (where enabled)::int as enabled
    from schedule
    where user_id not in (select id from profile where lower(email) = any(${excluded}))
  `;
  const camerasQuery = sql`select alias, src from camera_stream`;
  const feedsQuery = sql`select id, src from camera_feed`;
  const feedQuery = getBorderWaitTimes().then(
    (snapshot) => ({ fetchedAt: snapshot.fetchedAt, ports: snapshot.ports }),
    () => null,
  );

  const usageQuery = readUsageTotals().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const announcementsQuery = listAnnouncements().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const factsQuery = readFacts(mark);
  const arrivalsQuery = readArrivals().catch((error: unknown) => {
    mark(error, true);
    return null;
  });

  const guestDaysQuery = readGuestDays().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const guestViewsQuery = readGuestPortViews().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const exchangeQuery = readExchangeSummary().catch((error: unknown) => {
    mark(error, true);
    return null;
  });

  const chatQuery = readAdminChat(ANALYTICS_EXCLUDED_EMAILS.map((email) => email.trim().toLowerCase())).catch(
    (error: unknown) => {
      mark(error, true);
      return [] as AdminChatMessage[];
    },
  );

  const campaignsQuery = listCampaigns().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const businessesQuery = listAdminBusinesses().catch((error: unknown) => {
    mark(error, true);
    return [];
  });

  const opensQuery = readAppOpens(opensRange.from, opensRange.to).catch((error: unknown) => {
    mark(error, true);
    return null;
  });

  const [facts, accounts, alertTotals, devices, schedules, cameras, feeds, feed, rawUsageRows, announcements, arrivals, guestDays, guestViews, campaigns, businesses, exchange, opens, chatRows] =
    await Promise.all([
    factsQuery,
    accountsQuery.then(
      (rows) => asCount((rows[0] as { count?: unknown } | undefined)?.count),
      (error: unknown) => {
        mark(error, false);
        return 0;
      },
    ),
    alertTotalsQuery.then(
      (rows) =>
        (rows[0] as { alerts?: unknown; below?: unknown } | undefined) ?? {
          alerts: 0,
          below: 0,
        },
      (error: unknown) => {
        mark(error, true);
        return { alerts: 0, below: 0 };
      },
    ),
    devicesQuery.then(
      (rows) => asCount((rows[0] as { count?: unknown } | undefined)?.count),
      (error: unknown) => {
        mark(error, true);
        return 0;
      },
    ),
    schedulesQuery.then(
      (rows) =>
        (rows[0] as { total?: unknown; enabled?: unknown } | undefined) ?? { total: 0, enabled: 0 },
      (error: unknown) => {
        mark(error, true);
        return { total: 0, enabled: 0 };
      },
    ),
    camerasQuery.then(
      (rows) => rows as { alias: string; src: string }[],
      (error: unknown) => {
        mark(error, true);
        return [];
      },
    ),
    feedsQuery.then(
      (rows) => rows as { id: string; src: string }[],
      (error: unknown) => {
        mark(error, true);
        return [];
      },
    ),
    feedQuery,
    usageQuery,
    announcementsQuery,
    arrivalsQuery,
    guestDaysQuery,
    guestViewsQuery,
    campaignsQuery,
    businessesQuery,
    exchangeQuery,
    opensQuery,
    chatQuery,
  ]);

  const out = new Set(facts.profiles.filter((row) => isExcludedFromAnalytics(row.email)).map((row) => row.id));
  const usageRows = rawUsageRows.filter((row) => !out.has(row.userId));

  const built = buildInsights(
    {
      ...facts,
      usage: usageRows.map((row) => ({
        userId: row.userId,
        total: row.total,
        lastActive: row.lastActive,
        byKind: row.byKind as Record<string, number>,
      })),
    },
    now,
  );
  const guestGrowth = applyGuestGrowth(built.growth, guestDays);
  const insights: Insights = { ...built, growth: guestGrowth.growth, guestsBefore: guestGrowth.guestsBefore };
  const byNumber = new Map((feed?.ports ?? []).map((port) => [port.portNumber, port]));
  const labelOf = (portNumber: string): string => {
    const port = byNumber.get(portNumber);
    const name = port ? portName(port) : null;
    return name && !name.subtitleIsRegion && name.subtitle !== name.title
      ? `${name.title} · ${name.subtitle}`
      : (name?.title ?? portNumber);
  };
  const portLabels: Record<string, string> = {};
  for (const port of feed?.ports ?? []) portLabels[port.portNumber] = labelOf(port.portNumber);
  const alertCount = asCount(alertTotals.alerts);
  const below = asCount(alertTotals.below);
  const scheduleTotal = asCount(schedules.total);
  const scheduleOn = asCount(schedules.enabled);

  const chat = chatByBridge(chatRows, labelOf);
  const crossings = crossingRows(insights.crossings, guestViews, byNumber);
  const resolvedCameras = camerasFrom(cameras);
  const resolvedFeedGroups = feedGroupsFrom(feeds);
  const cameraDirectory = buildCameraDirectory(resolvedCameras, resolvedFeedGroups);
  const liveBorder = feed ? summarizeLiveBorder(feed.ports, crossings, chat) : null;
  const campaignNames = Object.fromEntries(campaigns.map((campaign) => [campaign.slug, campaign.name]));
  const map = buildAdminMap({
    insights,
    guestViews,
    chat,
    byNumber,
    labelOf,
    portLabels,
    campaignNames,
  });

  return {
    insights,
    crossings,
    stats: [
      { label: "Accounts", value: accounts, detail: "Profiles" },
      ...(arrivals
        ? [
            {
              label: "Guests",
              value: arrivals.total - arrivals.registered,
              detail: `Browsers, no account · ${(arrivals.weekTotal - arrivals.weekRegistered).toLocaleString("en-US")} new this week`,
            },
          ]
        : []),
      {
        label: "Alerts",
        value: alertCount,
        detail: below === 1 ? "1 under the limit" : `${below} under the limit`,
      },
      { label: "Devices", value: devices, detail: "Push addresses" },
      {
        label: "Alarms",
        value: scheduleTotal,
        detail: scheduleOn === 1 ? "1 turned on" : `${scheduleOn} turned on`,
      },
    ],
    usage: usageTotals(usageRows),
    cities: savedByCity(
      facts.preferences.filter((row) => !out.has(row.userId)),
      byNumber,
    ),
    accountTotal: accounts,
    cameras: resolvedCameras,
    feedGroups: resolvedFeedGroups,
    cameraDirectory,
    feed: feed ? { fetchedAt: feed.fetchedAt, ports: feed.ports.length } : null,
    liveBorder,
    deviceCount: devices,
    alertSummary: { total: alertCount, below },
    scheduleSummary: { total: scheduleTotal, enabled: scheduleOn },
    announcements,
    campaigns,
    businesses,
    arrivals,
    opens,
    exchange,
    portLabels,
    chat,
    map,
    problem,
  };
}

function buildAdminMap({
  insights,
  guestViews,
  chat,
  byNumber,
  labelOf,
  portLabels,
  campaignNames,
}: {
  insights: Insights;
  guestViews: GuestPortViews[];
  chat: AdminChatBridge[];
  byNumber: Map<string, PortWaitTime>;
  labelOf: (portNumber: string) => string;
  portLabels: Record<string, string>;
  campaignNames: Record<string, string>;
}): AdminMapData {
  const canonical = (portNumber: string) => REPEATED_PORT[portNumber] ?? portNumber;

  const usageByPort = new Map<
    string,
    {
      saved: number;
      alerts: number;
      alarms: number;
      people: number;
      opens: number;
      guestViewers: number;
      guestOpens: number;
      chatMessages: number;
      chatRiders: number;
      lastChatAt: string | null;
    }
  >();

  const ensurePort = (rawPort: string) => {
    const portNumber = canonical(rawPort);
    let entry = usageByPort.get(portNumber);
    if (!entry) {
      entry = {
        saved: 0,
        alerts: 0,
        alarms: 0,
        people: 0,
        opens: 0,
        guestViewers: 0,
        guestOpens: 0,
        chatMessages: 0,
        chatRiders: 0,
        lastChatAt: null,
      };
      usageByPort.set(portNumber, entry);
    }
    return entry;
  };

  for (const row of insights.crossings) {
    const entry = ensurePort(row.portNumber);
    entry.saved += row.saved;
    entry.alerts += row.alerts;
    entry.alarms += row.alarms;
    entry.people += row.people;
    entry.opens += row.opens;
  }
  for (const row of guestViews) {
    const entry = ensurePort(row.portNumber);
    entry.guestViewers += row.viewers;
    entry.guestOpens += row.opens;
  }
  for (const row of chat) {
    const entry = ensurePort(row.portNumber);
    entry.chatMessages += row.total;
    entry.chatRiders += row.riders;
    if (!entry.lastChatAt || row.lastAt > entry.lastChatAt) entry.lastChatAt = row.lastAt;
  }
  for (const portNumber of byNumber.keys()) {
    ensurePort(portNumber);
  }

  const placed: AdminMapBridge[] = [];
  let unplacedBridges = 0;

  for (const [portNumber, stats] of usageByPort.entries()) {
    const port = byNumber.get(portNumber);
    const location = port ? crossingLocation(port) : null;
    const totalPeople = Math.max(stats.people + stats.guestViewers, stats.chatRiders);
    const totalOpens = stats.opens + stats.guestOpens;
    const watching = stats.alerts + stats.alarms;
    const hasActivity = totalPeople > 0 || totalOpens > 0 || stats.chatMessages > 0 || stats.saved > 0 || watching > 0;

    if (!port || !location) {
      if (hasActivity) unplacedBridges += 1;
      continue;
    }

    const name = portName(port);
    const region = port.border.toLowerCase().includes("canad") ? "Canadian border" : "Mexican border";
    const reading = readLane(port, defaultMode(port));

    if (!hasActivity && reading.minutes === null) continue;

    placed.push({
      portNumber,
      label: labelOf(portNumber),
      title: name.title,
      city: name.city,
      region,
      location,
      people: stats.people,
      guestViewers: stats.guestViewers,
      totalPeople,
      opens: stats.opens,
      guestOpens: stats.guestOpens,
      totalOpens,
      saved: stats.saved,
      alerts: stats.alerts,
      alarms: stats.alarms,
      watching,
      chatMessages: stats.chatMessages,
      chatRiders: stats.chatRiders,
      lastChatAt: stats.lastChatAt,
      waitMinutes: reading.minutes,
      waitTone: reading.tone,
    });
  }

  const origins: AdminMapOrigin[] = [];
  for (const account of insights.accounts) {
    if (!account.location) continue;
    const nearest = nearestBorderCity(account.location);
    const sourceLabel = account.source
      ? REFERRAL_LABEL[account.source]
      : account.sourceState === "choosing"
        ? "Still choosing"
        : "Joined before we asked";
    origins.push({
      id: account.id,
      name: account.name,
      email: account.email,
      location: account.location,
      joinedAt: account.joinedAt,
      lastActive: account.lastActive,
      sourceLabel,
      campaignName: account.campaign ? (campaignNames[account.campaign] ?? account.campaign) : null,
      saved: account.saved,
      opens: account.opens,
      alerts: account.alerts,
      alarms: account.alarms,
      days: account.days,
      questions: account.questions,
      depth: account.depth,
      topBridges: account.topBridges.map((bridge) => ({
        portNumber: canonical(bridge.portNumber),
        label: portLabels[canonical(bridge.portNumber)] ?? portLabels[bridge.portNumber] ?? bridge.portNumber,
        opens: bridge.opens,
      })),
      nearestCity: nearest?.city ?? null,
      nearestMiles: nearest ? Math.round(nearest.miles) : null,
    });
  }

  return {
    bridges: spreadOverlappingBridges(placed),
    origins,
    totalAccounts: insights.accounts.length,
    unplacedAccounts: Math.max(0, insights.accounts.length - origins.length),
    unplacedBridges,
  };
}

function chatByBridge(rows: AdminChatMessage[], labelOf: (portNumber: string) => string): AdminChatBridge[] {
  const groups = new Map<string, AdminChatMessage[]>();
  for (const row of rows) {
    const list = groups.get(row.portNumber);
    if (list) list.push(row);
    else groups.set(row.portNumber, [row]);
  }
  return [...groups.entries()]
    .map(([portNumber, messages]) => ({
      portNumber,
      label: labelOf(portNumber),
      total: messages.length,
      riders: new Set(messages.map((message) => message.email)).size,
      lastAt: messages[0].at,
      messages,
    }))
    .sort((a, b) => b.total - a.total || b.lastAt.localeCompare(a.lastAt));
}

/** Across every account: how many people used each feature, and how many were active at all. */
function usageTotals(rows: UsageTotals[]): AdminUsageTotals {
  const byKind = Object.fromEntries(USAGE_KINDS.map((kind) => [kind, 0])) as Record<UsageKind, number>;
  for (const row of rows) {
    for (const kind of USAGE_KINDS) byKind[kind] += row.byKind[kind] ?? 0;
  }
  return { active: rows.length, byKind };
}

/**
 * Saved bridges grouped by the city CBP files them under, and by border. A person who saved two
 * bridges in one city is one account in that city. Across cities and regions the same person can
 * appear in more than one row, so those rows add up to more than the account total.
 */
function savedByCity(
  preferences: RawFacts["preferences"],
  byNumber: Map<string, PortWaitTime>,
): AdminCities {
  const cities = new Map<string, { city: string; region: AdminCity["region"]; people: Set<string>; saved: number }>();
  const regions = new Map<AdminCity["region"], { people: Set<string>; saved: number }>();
  const everyone = new Set<string>();
  let saved = 0;
  let unplaced = 0;

  for (const pref of preferences) {
    const mine = new Set(pref.wallet.map((entry) => REPEATED_PORT[entry.portNumber] ?? entry.portNumber));
    for (const portNumber of mine) {
      const port = byNumber.get(portNumber);
      if (!port) {
        unplaced += 1;
        continue;
      }
      const { city } = portName(port);
      const region = port.border.toLowerCase().includes("canad") ? "Canadian border" : "Mexican border";
      const key = `${region}|${city.toLowerCase()}`;
      const entry = cities.get(key) ?? { city, region, people: new Set<string>(), saved: 0 };
      entry.people.add(pref.userId);
      entry.saved += 1;
      cities.set(key, entry);
      const side = regions.get(region) ?? { people: new Set<string>(), saved: 0 };
      side.people.add(pref.userId);
      side.saved += 1;
      regions.set(region, side);
      everyone.add(pref.userId);
      saved += 1;
    }
  }

  return {
    accounts: everyone.size,
    saved,
    unplaced,
    regions: [...regions.entries()]
      .map(([region, side]) => ({ region, accounts: side.people.size, saved: side.saved }))
      .sort((a, b) => b.accounts - a.accounts),
    cities: [...cities.values()]
      .map((entry) => ({ city: entry.city, region: entry.region, accounts: entry.people.size, saved: entry.saved }))
      .sort((a, b) => b.accounts - a.accounts || b.saved - a.saved || a.city.localeCompare(b.city)),
  };
}

/** Account crossings plus any a guest opened that no account has touched, busiest first. */
function crossingRows(
  rows: Insights["crossings"],
  guestViews: GuestPortViews[],
  byNumber: Map<string, PortWaitTime>,
): AdminCrossing[] {
  const guests = new Map(guestViews.map((row) => [row.portNumber, row]));
  const listed = new Set(rows.map((row) => row.portNumber));
  const combined = [
    ...rows,
    ...guestViews
      .filter((row) => !listed.has(row.portNumber))
      .map((row) => ({
        portNumber: row.portNumber,
        saved: 0,
        alerts: 0,
        alarms: 0,
        people: 0,
        viewers: 0,
        opens: 0,
      })),
  ];
  return combined
    .map((row) => {
      const guest = guests.get(row.portNumber);
      const port = byNumber.get(row.portNumber);
      const name = port ? portName(port) : null;
      const label =
        name && !name.subtitleIsRegion && name.subtitle !== name.title
          ? `${name.title} · ${name.subtitle}`
          : (name?.title ?? row.portNumber);
      const minutes = port ? laneFor(port, defaultMode(port)).delayMinutes : null;
      return {
        ...row,
        label,
        waitMinutes: typeof minutes === "number" ? minutes : null,
        guestOpens: guest?.opens ?? 0,
        guestViewers: guest?.viewers ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.people + b.guestViewers - (a.people + a.guestViewers) ||
        b.opens + b.guestOpens - (a.opens + a.guestOpens) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, CROSSING_LIMIT);
}

function camerasFrom(rows: { alias: string; src: string }[]): AdminCamera[] {
  const saved = new Map(rows.map((row) => [row.alias, row.src]));
  const known = listedCameras();
  const knownAliases = new Set(known.map((camera) => camera.alias));
  const listed = known.map((camera) => {
    const src = saved.get(camera.alias);
    return {
      name: camera.name,
      alias: camera.alias,
      src: src || camera.src,
      source: src ? ("saved" as const) : ("fallback" as const),
    };
  });
  const extra = rows
    .filter((row) => !knownAliases.has(row.alias))
    .map((row) => ({
      name: row.alias,
      alias: row.alias,
      src: row.src,
      source: "saved" as const,
    }));
  return [...listed, ...extra];
}

function feedGroupsFrom(rows: { id: string; src: string }[]): AdminFeedGroup[] {
  const saved = new Map(rows.map((row) => [row.id, row.src]));
  const known = new Set<string>();
  const groups: AdminFeedGroup[] = FEED_GROUPS.map((group) => ({
    id: group.id,
    name: group.name,
    detail: `${group.border} · ${group.provider}`,
    feeds: group.feeds.map((feed) => {
      known.add(feed.id);
      const src = saved.get(feed.id);
      return {
        id: feed.id,
        label: feed.label,
        kind: feed.kind,
        src: src || feed.src,
        source: src ? ("saved" as const) : ("fallback" as const),
      };
    }),
  }));
  const extra = rows.filter((row) => row.id && !known.has(row.id));
  if (extra.length === 0) return groups;
  return [
    ...groups,
    {
      id: "other",
      name: "Other",
      detail: "Saved in the database",
      feeds: extra.map((row) => ({
        id: row.id,
        label: row.id,
        kind: null,
        src: row.src,
        source: "saved" as const,
      })),
    },
  ];
}

function buildCameraDirectory(cameras: AdminCamera[], feedGroups: AdminFeedGroup[]): CameraDirectoryItem[] {
  const groupMeta = new Map(FEED_GROUPS.map((group) => [group.id, group]));
  const items: CameraDirectoryItem[] = cameras.map((camera) => ({
    id: `brownsville:${camera.alias}`,
    label: camera.name,
    groupId: "brownsville",
    groupName: "Brownsville (Nuevo & Viejo)",
    border: "Mexico",
    provider: "Comtodo",
    pageUrl: "https://comtodo.com/",
    kind: "hls",
    src: camera.src,
    source: camera.source,
  }));

  for (const group of feedGroups) {
    const meta = groupMeta.get(group.id);
    for (const feed of group.feeds) {
      const feedMeta = meta?.feeds.find((entry) => entry.id === feed.id);
      items.push({
        id: feed.id,
        label: feed.label,
        groupId: group.id,
        groupName: group.name,
        border: meta?.border ?? "Other",
        provider: feedMeta?.provider ?? meta?.provider ?? "Database",
        pageUrl: feedMeta?.page ?? meta?.source ?? null,
        kind: feed.kind,
        src: feed.src,
        source: feed.source,
      });
    }
  }

  return items;
}

function jsonList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * One cheap read per table, joined in memory by account id. A table that does not exist yet counts
 * as empty, so a fresh database still renders.
 */
async function readFacts(mark: (error: unknown, quietWhenMissing: boolean) => void): Promise<Omit<RawFacts, "usage">> {
  const sql = database();
  const safe = <T,>(query: PromiseLike<unknown>, quiet: boolean): Promise<T[]> =>
    Promise.resolve(query).then(
      (rows) => rows as T[],
      (error: unknown) => {
        mark(error, quiet);
        return [];
      },
    );

  const [profiles, streaks, preferences, alerts, schedules, devices, views] = await Promise.all([
    safe<{
      id: string;
      name: string | null;
      email: string;
      created_at: unknown;
      updated_at: unknown;
      referral: string | null;
      referral_pending: unknown;
      referred_by: string | null;
      campaign: string | null;
      latitude: unknown;
      longitude: unknown;
    }>(
      sql`
        select id, name, email, created_at, updated_at, referral, referral_pending, referred_by,
               campaign, latitude, longitude
        from profile
        order by created_at desc
        limit ${ACCOUNT_LIMIT}
      `,
      false,
    ),
    safe<{ user_id: string; current_run: unknown; longest_run: unknown; total_days: unknown; last_day: string | null }>(
      sql`select user_id, current_run, longest_run, total_days, last_day from streak`,
      true,
    ),
    safe<{ user_id: string; locale: string | null; wallet: unknown; pins: unknown }>(
      sql`select user_id, locale, wallet, pins from preference`,
      true,
    ),
    safe<{ user_id: string; port_number: string }>(sql`select user_id, port_number from wait_alert`, true),
    safe<{ user_id: string; ports: unknown; enabled: boolean }>(
      sql`select user_id, ports, enabled from schedule`,
      true,
    ),
    safe<{ user_id: string; count: unknown }>(
      sql`select user_id, count(*)::int as count from push_subscription group by user_id`,
      true,
    ),
    readPortViews().catch((error: unknown) => {
      mark(error, true);
      return [];
    }),
  ]);

  return {
    profiles: profiles.flatMap((row) => {
      const createdAt = iso(row.created_at);
      if (!row.email || !createdAt) return [];
      return [
        {
          id: row.id,
          name: row.name ?? "",
          email: row.email,
          createdAt,
          updatedAt: iso(row.updated_at) ?? createdAt,
          referral: row.referral,
          referralPending: row.referral_pending === true || row.referral_pending === "t",
          referredBy: row.referred_by,
          campaign: typeof row.campaign === "string" ? row.campaign : null,
          location: geoPointFrom(row.latitude, row.longitude),
        },
      ];
    }),
    streaks: streaks.map((row) => ({
      userId: row.user_id,
      current: asCount(row.current_run),
      longest: asCount(row.longest_run),
      totalDays: asCount(row.total_days),
      lastDay: row.last_day,
    })),
    preferences: preferences.map((row) => ({
      userId: row.user_id,
      locale: row.locale,
      wallet: jsonList(row.wallet).flatMap((entry) =>
        entry && typeof entry === "object" && "portNumber" in entry && typeof entry.portNumber === "string"
          ? [{ portNumber: entry.portNumber }]
          : [],
      ),
      pins: jsonList(row.pins).length,
    })),
    alerts: alerts.map((row) => ({ userId: row.user_id, portNumber: row.port_number })),
    schedules: schedules.map((row) => ({
      userId: row.user_id,
      ports: jsonList(row.ports).filter((port): port is string => typeof port === "string"),
      enabled: row.enabled,
    })),
    devices: devices.map((row) => ({ userId: row.user_id, count: asCount(row.count) })),
    views,
  };
}
