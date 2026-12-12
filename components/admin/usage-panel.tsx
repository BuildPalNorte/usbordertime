"use client";

import {
  AdminDisclosure,
  AdminExpandButton,
  AdminSearchInput,
  AdminSegmentedControl,
} from "@/components/admin/admin-controls";
import {
  AdminBadge,
  AdminEmpty,
  AdminMeterBar,
  AdminSection,
  AdminSplitBar,
  AdminStatStrip,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { useAdminNav } from "@/components/admin/admin-shell";
import type { OftenRow } from "@/lib/admin-insights";
import { formatAgo, formatMoment } from "@/lib/admin-time";
import {
  CROSSING_SORTS,
  crossingMetricValue,
  filterAndSortCrossings,
  filterChatBridges,
  splitCrossingLabel,
  summarizeUsage,
  type AdminChatBridge,
  type AdminCities,
  type AdminCrossing,
  type AdminExchangeSummary,
  type AdminUsageTotals,
  type ChatFilter,
  type CrossingSort,
  type RegionFilter,
} from "@/lib/admin-usage";
import { OFTEN_OPENS } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { TONE_DOT, toneForMinutes } from "@/lib/ports";
import { USAGE_KINDS, USAGE_LABEL, type UsageKind } from "@/lib/usage";
import { ArrowTopRightOnSquareIcon } from "@heroicons-animated/react/arrow-top-right-on-square";
import { BellAlertIcon } from "@heroicons-animated/react/bell-alert";
import { BookmarkIcon } from "@heroicons-animated/react/bookmark";
import { CalendarDaysIcon } from "@heroicons-animated/react/calendar-days";
import { ChatBubbleLeftRightIcon } from "@heroicons-animated/react/chat-bubble-left-right";
import { ChevronRightIcon } from "@heroicons-animated/react/chevron-right";
import { ClockIcon } from "@heroicons-animated/react/clock";
import { FlagIcon } from "@heroicons-animated/react/flag";
import { HandThumbUpIcon } from "@heroicons-animated/react/hand-thumb-up";
import { MapPinIcon } from "@heroicons-animated/react/map-pin";
import { PhotoIcon } from "@heroicons-animated/react/photo";
import { SparklesIcon } from "@heroicons-animated/react/sparkles";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type RefAttributes,
} from "react";

type AnimatedIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type IconComponent = ForwardRefExoticComponent<
  HTMLAttributes<HTMLDivElement> & { size?: number } & RefAttributes<AnimatedIconHandle>
>;

const USAGE_ICON: Record<UsageKind, IconComponent> = {
  visit: CalendarDaysIcon,
  ask: SparklesIcon,
  alert: BellAlertIcon,
  alarm: ClockIcon,
  sync: BookmarkIcon,
  open: ArrowTopRightOnSquareIcon,
  chat: ChatBubbleLeftRightIcon,
  flagged: FlagIcon,
};

function usd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function UsagePanel({
  cities,
  chat,
  crossings,
  usage,
  exchange,
  often,
  portLabels,
  emailToAccountId,
  now,
}: {
  cities: AdminCities;
  chat: AdminChatBridge[];
  crossings: AdminCrossing[];
  usage: AdminUsageTotals;
  exchange: AdminExchangeSummary | null;
  often: OftenRow[];
  portLabels: Record<string, string>;
  emailToAccountId?: Record<string, string>;
  now: number;
}) {
  const { crossingsIntent } = useAdminNav();
  const [crossingQuery, setCrossingQuery] = useState(() => crossingsIntent?.query ?? "");
  const [chatFilter, setChatFilter] = useState<ChatFilter>(() => crossingsIntent?.chatFilter ?? "all");
  const chatSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!crossingsIntent?.focusChat) return;
    const timer = window.setTimeout(() => {
      chatSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [crossingsIntent]);

  const summary = useMemo(
    () => summarizeUsage({ crossings, chat, usage }),
    [crossings, chat, usage],
  );

  const stats = useMemo(
    () => [
      {
        label: "Active accounts",
        value: usage.active,
        detail: `${summary.totalActions.toLocaleString("en-US")} actions logged`,
      },
      {
        label: "Saved bridges",
        value: cities.saved,
        detail: `${plural(cities.accounts, "account", "accounts")}, ${plural(cities.cities.length, "city", "cities")}`,
      },
      {
        label: "Crossing opens",
        value: summary.totalOpens,
        detail: `${summary.accountOpens.toLocaleString("en-US")} accounts, ${summary.guestOpens.toLocaleString("en-US")} guests`,
        emphasis: "accent" as const,
      },
      {
        label: "Bridge chat",
        value: summary.chatMessages,
        detail:
          chat.length > 0
            ? `${plural(chat.length, "bridge", "bridges")}, ${plural(summary.chatRiders, "rider", "riders")}`
            : "No messages yet",
      },
    ],
    [usage.active, summary, cities.saved, cities.accounts, cities.cities.length, chat.length],
  );

  return (
    <div className="flex min-w-0 flex-col gap-10">
      <AdminStatStrip items={stats} columns={4} />

      <CrossingsExplorer
        crossings={crossings}
        query={crossingQuery}
        onQueryChange={setCrossingQuery}
      />

      <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-10 lg:col-span-7">
          <FeatureUseCard usage={usage} />
          {exchange && exchange.conversions > 0 && <ExchangeCard exchange={exchange} />}
        </div>
        <div className="min-w-0 lg:col-span-5">
          <SavedByCityCard cities={cities} />
        </div>
      </div>

      <div ref={chatSectionRef} className="grid min-w-0 gap-10 lg:grid-cols-2 lg:gap-10">
        <ChatByBridgeCard
          chat={chat}
          photoCount={summary.chatPhotos}
          flaggedCount={summary.chatFlagged}
          filter={chatFilter}
          onFilterChange={setChatFilter}
          emailToAccountId={emailToAccountId}
          now={now}
        />
        <OpenedOftenCard often={often} portLabels={portLabels} now={now} />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Crossings Explorer                                                         */
/* -------------------------------------------------------------------------- */

function CrossingsExplorer({
  crossings,
  query,
  onQueryChange,
}: {
  crossings: AdminCrossing[];
  query: string;
  onQueryChange: (next: string) => void;
}) {
  const [sort, setSort] = useState<CrossingSort>("people");
  const [expandedPort, setExpandedPort] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const visible = useMemo(
    () => filterAndSortCrossings(crossings, query, sort),
    [crossings, query, sort],
  );

  const topMetric = useMemo(() => {
    let max = 1;
    for (const crossing of visible) {
      const val = crossingMetricValue(crossing, sort);
      if (val !== null && val > max) max = val;
    }
    return max;
  }, [visible, sort]);

  const initialLimit = 8;
  const shown = showAll || visible.length <= initialLimit ? visible : visible.slice(0, initialLimit);

  return (
    <AdminSection
      title="Crossings"
      hint="Who saved, watches, or opens each crossing, next to its live CBP wait. Select any row to inspect the account and guest split."
      action={
        crossings.length > 0 ? (
          <AdminBadge>{plural(visible.length, "crossing", "crossings")}</AdminBadge>
        ) : undefined
      }
    >
      {crossings.length === 0 ? (
        <AdminEmpty
          icon={<MapPinIcon size={20} className="flex items-center" aria-hidden />}
          title="No crossing activity yet"
          detail="Crossings appear here once riders save, watch, or open a bridge."
        />
      ) : (
        <AdminSurface>
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-line p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <AdminSearchInput
              value={query}
              onChange={(next) => {
                onQueryChange(next);
                setShowAll(false);
              }}
              placeholder="Filter crossings or port number"
              ariaLabel="Filter crossings"
              className="sm:max-w-xs sm:flex-1"
            />
            <AdminSegmentedControl
              label="Sort crossings by"
              size="sm"
              options={CROSSING_SORTS}
              value={sort}
              onChange={setSort}
            />
          </div>

          {visible.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[14px] font-medium text-foreground">No crossings match &ldquo;{query.trim()}&rdquo;</p>
              <button
                type="button"
                onClick={() => {
                  haptic("light");
                  onQueryChange("");
                }}
                className="mt-2 inline-flex h-9 items-center rounded-full border border-line bg-background px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-strong"
              >
                Clear filter
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-line">
                {shown.map((crossing) => {
                  const isOpen = expandedPort === crossing.portNumber;
                  const { title, subtitle } = splitCrossingLabel(crossing.label);
                  const totalPeople = crossing.people + crossing.guestViewers;
                  const totalOpens = crossing.opens + crossing.guestOpens;
                  const watching = crossing.alerts + crossing.alarms;
                  const currentValue = crossingMetricValue(crossing, sort);
                  const share = currentValue !== null ? currentValue / topMetric : 0;
                  const waitTone = crossing.waitMinutes !== null ? toneForMinutes(crossing.waitMinutes) : null;

                  return (
                    <li key={crossing.portNumber}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => {
                          haptic("selection");
                          setExpandedPort(isOpen ? null : crossing.portNumber);
                        }}
                        className="group flex w-full flex-col gap-2.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2">
                            <ChevronRightIcon
                              size={16}
                              aria-hidden
                              className={cn(
                                "mt-0.5 flex shrink-0 items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
                                isOpen && "rotate-90 text-foreground",
                              )}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-medium text-foreground">
                                {title}
                                {subtitle && (
                                  <span className="ml-1.5 text-[13px] font-normal text-muted">{subtitle}</span>
                                )}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted tabular-nums">
                                <span>{crossing.saved.toLocaleString("en-US")} saved</span>
                                <span>{watching.toLocaleString("en-US")} watching</span>
                                <span>{totalOpens.toLocaleString("en-US")} opens</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5">
                            <div className="text-right">
                              <p className="text-[15px] leading-tight font-semibold text-foreground tabular-nums">
                                {sort === "opens"
                                  ? plural(totalOpens, "open", "opens")
                                  : sort === "saved"
                                    ? `${crossing.saved.toLocaleString("en-US")} saved`
                                    : sort === "watching"
                                      ? `${watching.toLocaleString("en-US")} watching`
                                      : sort === "wait"
                                        ? crossing.waitMinutes !== null
                                          ? `${crossing.waitMinutes} min`
                                          : "No wait"
                                        : plural(totalPeople, "person", "people")}
                              </p>
                              <div className="mt-1 inline-flex items-center justify-end gap-1.5 text-[12px] text-muted tabular-nums">
                                {waitTone ? (
                                  <>
                                    <span className={cn("size-2 rounded-full", TONE_DOT[waitTone])} aria-hidden />
                                    <span>{crossing.waitMinutes} min now</span>
                                  </>
                                ) : (
                                  <span>No wait data</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pl-6">
                          <AdminMeterBar
                            share={share}
                            tone={sort === "opens" ? "accent" : "foreground"}
                          />
                        </div>
                      </button>

                      <AdminDisclosure open={isOpen}>
                        <div className="border-t border-line bg-background/60 px-4 py-4 sm:pl-10">
                          <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
                              <dt className="text-[11px] font-medium text-muted">Saved in wallets</dt>
                              <dd className="mt-1 text-[18px] leading-none font-bold tabular-nums">
                                {crossing.saved.toLocaleString("en-US")}
                              </dd>
                            </div>
                            <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
                              <dt className="text-[11px] font-medium text-muted">Wait alerts</dt>
                              <dd className="mt-1 text-[18px] leading-none font-bold tabular-nums">
                                {crossing.alerts.toLocaleString("en-US")}
                              </dd>
                            </div>
                            <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
                              <dt className="text-[11px] font-medium text-muted">Alarms</dt>
                              <dd className="mt-1 text-[18px] leading-none font-bold tabular-nums">
                                {crossing.alarms.toLocaleString("en-US")}
                              </dd>
                            </div>
                            <div className="rounded-2xl border border-line bg-surface px-3 py-2.5">
                              <dt className="text-[11px] font-medium text-muted">Port ID</dt>
                              <dd className="mt-1 font-mono text-[14px] leading-none font-medium text-foreground">
                                {crossing.portNumber}
                              </dd>
                            </div>
                          </dl>

                          {totalOpens > 0 && (
                            <div className="mt-3 rounded-2xl border border-line bg-surface px-3.5 py-3">
                              <p className="mb-2 text-[12px] font-medium text-muted">Opens breakdown</p>
                              <AdminSplitBar
                                segments={[
                                  {
                                    label: "Accounts",
                                    value: crossing.opens,
                                    detail: `by ${plural(crossing.viewers, "account", "accounts")}`,
                                    tone: "foreground",
                                  },
                                  {
                                    label: "Guests",
                                    value: crossing.guestOpens,
                                    detail: `by ${plural(crossing.guestViewers, "guest", "guests")}`,
                                    tone: "accent",
                                  },
                                ]}
                              />
                            </div>
                          )}
                        </div>
                      </AdminDisclosure>
                    </li>
                  );
                })}
              </ul>

              {visible.length > initialLimit && (
                <AdminExpandButton
                  expanded={showAll}
                  total={visible.length}
                  noun="crossings"
                  onToggle={() => setShowAll((value) => !value)}
                />
              )}
            </>
          )}
        </AdminSurface>
      )}
    </AdminSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Feature Use                                                                */
/* -------------------------------------------------------------------------- */

function FeatureUseCard({ usage }: { usage: AdminUsageTotals }) {
  const ordered = useMemo(() => {
    const core = USAGE_KINDS.filter((kind) => kind !== "flagged")
      .map((kind) => ({ kind, count: usage.byKind[kind] ?? 0 }))
      .sort((a, b) => b.count - a.count);
    const flaggedCount = usage.byKind.flagged ?? 0;
    return { core, flaggedCount };
  }, [usage.byKind]);

  const peak = Math.max(1, ...ordered.core.map((item) => item.count));

  return (
    <AdminSection
      title="Feature use"
      hint="Everything riders have done, ranked from most to least frequent."
      action={
        usage.active > 0 ? (
          <AdminBadge tone="accent">{plural(usage.active, "active account", "active accounts")}</AdminBadge>
        ) : undefined
      }
    >
      {usage.active === 0 ? (
        <AdminEmpty
          icon={<SparklesIcon size={20} className="flex items-center" aria-hidden />}
          title="No feature activity yet"
          detail="Visits, questions, alerts, alarms, saves, and chat actions appear here once accounts use the app."
        />
      ) : (
        <AdminSurface>
          <ul className="divide-y divide-line">
            {ordered.core.map(({ kind, count }) => {
              const Icon = USAGE_ICON[kind];
              const perAccount = usage.active > 0 ? count / usage.active : 0;
              return (
                <li key={kind} className="px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface-strong text-muted">
                        <Icon size={16} className="flex items-center" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">{USAGE_LABEL[kind]}</p>
                        {count > 0 && (
                          <p className="text-[12px] text-muted tabular-nums">
                            {perAccount >= 10
                              ? `${Math.round(perAccount).toLocaleString("en-US")} per active account`
                              : `${perAccount.toFixed(1)} per active account`}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="shrink-0 text-[16px] font-semibold text-foreground tabular-nums">
                      {count.toLocaleString("en-US")}
                    </p>
                  </div>
                  <AdminMeterBar
                    share={count / peak}
                    tone={kind === "open" || kind === "ask" ? "accent" : "foreground"}
                    className="mt-2.5"
                  />
                </li>
              );
            })}

            {/* Moderation row kept visible with clear visual distinction when non-zero */}
            <li className="flex items-center justify-between gap-3 bg-background/45 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-xl",
                    ordered.flaggedCount > 0 ? "bg-danger/12 text-danger" : "bg-surface-strong text-muted",
                  )}
                >
                  <FlagIcon size={16} className="flex items-center" aria-hidden />
                </span>
                <p className="truncate text-[14px] font-medium text-foreground">{USAGE_LABEL.flagged}</p>
              </div>
              <AdminBadge tone={ordered.flaggedCount > 0 ? "danger" : "default"}>
                {ordered.flaggedCount.toLocaleString("en-US")}
              </AdminBadge>
            </li>
          </ul>
        </AdminSurface>
      )}
    </AdminSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Exchange                                                                   */
/* -------------------------------------------------------------------------- */

function ExchangeCard({ exchange }: { exchange: AdminExchangeSummary }) {
  const weekShare = exchange.conversions > 0 ? exchange.last7 / exchange.conversions : 0;

  return (
    <AdminSection
      title="Exchange"
      hint="Amounts riders settled on in the currency converter, expressed in US dollars."
      action={<AdminBadge>{plural(exchange.people, "person", "people")}</AdminBadge>}
    >
      <AdminSurface>
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
          <div className="bg-surface px-4 py-3.5">
            <dt className="text-[12px] font-medium text-muted">Conversions</dt>
            <dd className="mt-1.5 text-[22px] leading-none font-bold tracking-[-0.03em] tabular-nums">
              {exchange.conversions.toLocaleString("en-US")}
            </dd>
          </div>
          <div className="bg-surface px-4 py-3.5">
            <dt className="text-[12px] font-medium text-muted">Last 7 days</dt>
            <dd className="mt-1.5 text-[22px] leading-none font-bold tracking-[-0.03em] text-accent tabular-nums">
              {exchange.last7.toLocaleString("en-US")}
            </dd>
            <p className="mt-1 text-[11px] text-muted tabular-nums">{percent(weekShare)} of all</p>
          </div>
          <div className="bg-surface px-4 py-3.5">
            <dt className="text-[12px] font-medium text-muted">Typical amount</dt>
            <dd className="mt-1.5 text-[22px] leading-none font-bold tracking-[-0.03em] tabular-nums">
              {usd(exchange.medianUsd)}
            </dd>
          </div>
          <div className="bg-surface px-4 py-3.5">
            <dt className="text-[12px] font-medium text-muted">Largest amount</dt>
            <dd className="mt-1.5 text-[22px] leading-none font-bold tracking-[-0.03em] tabular-nums">
              {usd(exchange.maxUsd)}
            </dd>
          </div>
        </dl>

        <div className="border-t border-line px-4 py-3.5">
          <p className="mb-2 text-[12px] font-medium text-muted">Started from</p>
          <AdminSplitBar
            segments={[
              { label: "USD", value: exchange.fromUsd, tone: "foreground" },
              { label: "MXN", value: exchange.fromMxn, tone: "accent" },
            ]}
          />
        </div>
      </AdminSurface>
    </AdminSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Saved by City                                                              */
/* -------------------------------------------------------------------------- */

function SavedByCityCard({ cities }: { cities: AdminCities }) {
  const [region, setRegion] = useState<RegionFilter>("all");
  const [showAll, setShowAll] = useState(false);

  const mexican = cities.regions.find((entry) => entry.region === "Mexican border");
  const canadian = cities.regions.find((entry) => entry.region === "Canadian border");
  const hasBothRegions = Boolean(mexican && canadian);

  const filtered = useMemo(
    () => (region === "all" ? cities.cities : cities.cities.filter((row) => row.region === region)),
    [cities.cities, region],
  );

  const initialLimit = 8;
  const shown = showAll || filtered.length <= initialLimit ? filtered : filtered.slice(0, initialLimit);

  return (
    <AdminSection
      title="Saved by city"
      hint={`Where riders keep their bridges. ${plural(cities.accounts, "account", "accounts")} saved ${plural(cities.saved, "bridge", "bridges")}. One person with bridges in two cities counts in both.`}
    >
      {cities.cities.length === 0 ? (
        <AdminEmpty
          icon={<BookmarkIcon size={20} className="flex items-center" aria-hidden />}
          title="No saved bridges yet"
          detail="Cities appear once accounts add crossings to their wallet."
        />
      ) : (
        <div className="flex flex-col gap-3">
          <AdminSurface>
            {/* Border split summary */}
            <div className="border-b border-line px-4 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-muted">Border distribution</p>
                {hasBothRegions && (
                  <AdminSegmentedControl
                    label="Filter cities by border"
                    size="sm"
                    value={region}
                    onChange={(next) => {
                      setRegion(next);
                      setShowAll(false);
                    }}
                    options={[
                      { id: "all", label: "All" },
                      { id: "Mexican border", label: "Mexico" },
                      { id: "Canadian border", label: "Canada" },
                    ]}
                  />
                )}
              </div>

              <AdminSplitBar
                className="mt-3"
                segments={[
                  {
                    label: "Mexican border",
                    value: mexican?.saved ?? 0,
                    detail: mexican ? `(${plural(mexican.accounts, "account", "accounts")})` : undefined,
                    tone: "foreground",
                  },
                  {
                    label: "Canadian border",
                    value: canadian?.saved ?? 0,
                    detail: canadian ? `(${plural(canadian.accounts, "account", "accounts")})` : undefined,
                    tone: "accent",
                  },
                ]}
              />
            </div>

            {/* City ranking */}
            <ul className="divide-y divide-line">
              {shown.map((row) => {
                const share = cities.accounts > 0 ? row.accounts / cities.accounts : 0;
                return (
                  <li key={`${row.region}:${row.city}`} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">{row.city}</p>
                        <p className="text-[12px] text-muted tabular-nums">
                          {region === "all" ? `${row.region === "Canadian border" ? "Canada" : "Mexico"}, ` : ""}
                          {percent(share)} of accounts, {plural(row.saved, "bridge", "bridges")}
                        </p>
                      </div>
                      <p className="shrink-0 text-[15px] font-semibold text-foreground tabular-nums">
                        {row.accounts.toLocaleString("en-US")}
                      </p>
                    </div>
                    <AdminMeterBar
                      share={share}
                      tone={row.region === "Canadian border" ? "accent" : "foreground"}
                      className="mt-2"
                    />
                  </li>
                );
              })}
            </ul>

            {filtered.length > initialLimit && (
              <AdminExpandButton
                expanded={showAll}
                total={filtered.length}
                noun="cities"
                onToggle={() => setShowAll((value) => !value)}
              />
            )}
          </AdminSurface>

          {cities.unplaced > 0 && (
            <p className="px-1 text-[12px] text-muted">
              {plural(cities.unplaced, "saved bridge is", "saved bridges are")} at a crossing not listed in the CBP
              feed right now, so {cities.unplaced === 1 ? "it has" : "they have"} no city.
            </p>
          )}
        </div>
      )}
    </AdminSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Chat by Bridge                                                             */
/* -------------------------------------------------------------------------- */

function ChatByBridgeCard({
  chat,
  photoCount,
  flaggedCount,
  filter,
  onFilterChange,
  emailToAccountId,
  now,
}: {
  chat: AdminChatBridge[];
  photoCount: number;
  flaggedCount: number;
  filter: ChatFilter;
  onFilterChange: (next: ChatFilter) => void;
  emailToAccountId?: Record<string, string>;
  now: number;
}) {
  const { focusAccount } = useAdminNav();
  const [openPort, setOpenPort] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => filterChatBridges(chat, filter), [chat, filter]);
  const initialLimit = 5;
  const shown = showAll || filtered.length <= initialLimit ? filtered : filtered.slice(0, initialLimit);
  const hasFilters = photoCount > 0 || flaggedCount > 0;

  return (
    <AdminSection
      title="Chat by bridge"
      hint="Check-in messages grouped by crossing, busiest first. Select any author to inspect their rider profile."
      action={
        hasFilters ? (
          <AdminSegmentedControl
            label="Filter chat messages"
            size="sm"
            value={filter}
            onChange={(next) => {
              onFilterChange(next);
              setOpenPort(null);
              setShowAll(false);
            }}
            options={[
              { id: "all", label: "All" },
              ...(photoCount > 0 ? [{ id: "photos" as const, label: "Photos", count: photoCount }] : []),
              ...(flaggedCount > 0 ? [{ id: "flagged" as const, label: "Flagged", count: flaggedCount }] : []),
            ]}
          />
        ) : undefined
      }
    >
      {chat.length === 0 ? (
        <AdminEmpty
          icon={<ChatBubbleLeftRightIcon size={20} className="flex items-center" aria-hidden />}
          title="No bridge chat messages yet"
          detail="Messages riders send from a crossing's check-in thread show up here."
        />
      ) : filtered.length === 0 ? (
        <AdminEmpty
          icon={<ChatBubbleLeftRightIcon size={20} className="flex items-center" aria-hidden />}
          title="No messages in this filter"
          detail="Switch back to All to inspect every bridge thread."
        />
      ) : (
        <AdminSurface>
          <ul className="divide-y divide-line">
            {shown.map((bridge) => {
              const isOpen = openPort === bridge.portNumber;
              const { title, subtitle } = splitCrossingLabel(bridge.label);
              return (
                <li key={bridge.portNumber}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      haptic("selection");
                      setOpenPort(isOpen ? null : bridge.portNumber);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <ChevronRightIcon
                        size={16}
                        aria-hidden
                        className={cn(
                          "mt-0.5 flex shrink-0 items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
                          isOpen && "rotate-90 text-foreground",
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">
                          {title}
                          {subtitle && (
                            <span className="ml-1.5 text-[12px] font-normal text-muted">{subtitle}</span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted tabular-nums">
                          {plural(bridge.riders, "rider", "riders")}, last {formatAgo(bridge.lastAt, now)}
                        </p>
                      </div>
                    </div>
                    <AdminBadge tone="default">{plural(bridge.total, "message", "messages")}</AdminBadge>
                  </button>

                  <AdminDisclosure open={isOpen}>
                    <ul className="max-h-[26rem] divide-y divide-line overflow-y-auto overscroll-contain border-t border-line bg-background/60">
                      {bridge.messages.map((message) => {
                        const authorId = emailToAccountId?.[message.email.toLowerCase()];
                        return (
                        <li key={message.id} className="px-4 py-3.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                            <p className="min-w-0 truncate text-[13px] font-medium text-foreground">
                              {authorId ? (
                                <button
                                  type="button"
                                  onClick={() => focusAccount(authorId)}
                                  className="font-medium text-foreground hover:text-accent hover:underline"
                                >
                                  {message.name}
                                </button>
                              ) : (
                                message.name
                              )}
                              <span className="ml-1.5 font-normal text-muted">{message.email}</span>
                            </p>
                            <span
                              className="shrink-0 text-[12px] text-muted tabular-nums"
                              title={formatMoment(message.at, now)}
                            >
                              {formatAgo(message.at, now)}
                            </span>
                          </div>

                          {message.replyTo && (
                            <p className="mt-2 rounded-xl border-l-2 border-accent bg-surface px-3 py-1.5 text-[12px] text-muted">
                              {message.replyTo}
                            </p>
                          )}

                          {message.message && (
                            <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-foreground">
                              {message.message}
                            </p>
                          )}

                          {(message.hasPhoto || message.hidden || message.reports > 0 || message.reactions > 0) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {message.hasPhoto && (
                                <AdminBadge tone="accent">
                                  <PhotoIcon size={14} className="flex items-center" aria-hidden />
                                  Photo attached
                                </AdminBadge>
                              )}
                              {message.reactions > 0 && (
                                <AdminBadge>
                                  <HandThumbUpIcon size={14} className="flex items-center" aria-hidden />
                                  {plural(message.reactions, "reaction", "reactions")}
                                </AdminBadge>
                              )}
                              {message.reports > 0 && (
                                <AdminBadge tone="danger">
                                  <FlagIcon size={14} className="flex items-center" aria-hidden />
                                  {plural(message.reports, "report", "reports")}
                                </AdminBadge>
                              )}
                              {message.hidden && <AdminBadge tone="danger">Hidden by reports</AdminBadge>}
                            </div>
                          )}
                        </li>
                        );
                      })}
                    </ul>
                  </AdminDisclosure>
                </li>
              );
            })}
          </ul>

          {filtered.length > initialLimit && (
            <AdminExpandButton
              expanded={showAll}
              total={filtered.length}
              noun="bridges"
              onToggle={() => setShowAll((value) => !value)}
            />
          )}
        </AdminSurface>
      )}
    </AdminSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Opened Often, No Alert                                                     */
/* -------------------------------------------------------------------------- */

function OpenedOftenCard({
  often,
  portLabels,
  now,
}: {
  often: OftenRow[];
  portLabels: Record<string, string>;
  now: number;
}) {
  const { focusAccount } = useAdminNav();
  const [showAll, setShowAll] = useState(false);
  const initialLimit = 8;
  const shown = showAll || often.length <= initialLimit ? often : often.slice(0, initialLimit);
  const peak = Math.max(1, ...often.map((row) => row.opens));

  return (
    <AdminSection
      title="Opened often, no alert"
      hint={`Accounts that opened a crossing ${OFTEN_OPENS} or more times without setting a wait alert or alarm on it. Select a rider to inspect their profile.`}
      action={often.length > 0 ? <AdminBadge tone="accent">{plural(often.length, "rider", "riders")}</AdminBadge> : undefined}
    >
      {often.length === 0 ? (
        <AdminEmpty
          icon={<BellAlertIcon size={20} className="flex items-center" aria-hidden />}
          title="No unalerted frequent viewers"
          detail={`Everyone who checked a bridge ${OFTEN_OPENS}+ times already has an alert or alarm set.`}
        />
      ) : (
        <AdminSurface>
          <ul className="divide-y divide-line">
            {shown.map((row) => {
              const label = portLabels[row.portNumber] ?? row.portNumber;
              return (
                <li key={`${row.userId}:${row.portNumber}`}>
                  <button
                    type="button"
                    onClick={() => focusAccount(row.userId)}
                    className="block w-full px-4 py-3 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-foreground">{row.name}</p>
                        <p className="mt-0.5 truncate text-[12px] text-muted">
                          {label}
                          {row.lastOpenedAt ? `, last ${formatAgo(row.lastOpenedAt, now)}` : ""}
                        </p>
                      </div>
                      <AdminBadge tone="accent">{plural(row.opens, "open", "opens")}</AdminBadge>
                    </div>
                    <AdminMeterBar share={row.opens / peak} tone="accent" className="mt-2" />
                  </button>
                </li>
              );
            })}
          </ul>

          {often.length > initialLimit && (
            <AdminExpandButton
              expanded={showAll}
              total={often.length}
              noun="people"
              onToggle={() => setShowAll((value) => !value)}
            />
          )}
        </AdminSurface>
      )}
    </AdminSection>
  );
}
