"use client";

import { useAdminNav } from "@/components/admin/admin-shell";
import { AppOpens } from "@/components/admin/app-opens";
import {
  AdminBadge,
  AdminEmpty,
  AdminMeterBar,
  AdminSection,
  AdminStatStrip,
  AdminSurface,
  type AdminStatItem,
} from "@/components/admin/admin-primitives";
import type { FunnelStep, StepKey } from "@/lib/admin-insights";
import { funnelWithStepRates, type LiveBorderSummary } from "@/lib/admin-pulse";
import { formatAgo } from "@/lib/admin-time";
import type { AppOpens as AppOpensData } from "@/lib/app-opens";
import { chatClosed } from "@/lib/check-in";
import { cn } from "@/lib/cn";
import { TONE_DOT } from "@/lib/ports";
import type { Arrivals } from "@/lib/visitor.server";
import { ChatBubbleLeftRightIcon } from "@heroicons-animated/react/chat-bubble-left-right";
import { ChevronRightIcon } from "@heroicons-animated/react/chevron-right";
import { MegaphoneIcon } from "@heroicons-animated/react/megaphone";
import { SignalIcon } from "@heroicons-animated/react/signal";
import { useMemo } from "react";

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function PulsePanel({
  accountTotal,
  recentActive,
  idleAccounts,
  arrivals,
  deviceCount,
  alertSummary,
  scheduleSummary,
  feed,
  liveBorder,
  opens,
  funnel,
  chatMessages,
  chatBridges,
  flaggedChatCount,
  now,
}: {
  accountTotal: number;
  recentActive: number;
  idleAccounts: number;
  arrivals: Arrivals | null;
  deviceCount: number;
  alertSummary: { total: number; below: number };
  scheduleSummary: { total: number; enabled: number };
  feed: { fetchedAt: string; ports: number } | null;
  liveBorder: LiveBorderSummary | null;
  opens: AppOpensData | null;
  funnel: FunnelStep[];
  chatMessages: number;
  chatBridges: number;
  flaggedChatCount: number;
  now: number;
}) {
  const {
    openTab,
    filterRidersByActivity,
    filterRidersByStep,
    openCrossings,
    announcements,
  } = useAdminNav();

  const activeAnnouncement = useMemo(
    () => announcements.find((entry) => entry.status === "sent" && entry.active) ?? null,
    [announcements],
  );
  const scheduledAnnouncements = useMemo(
    () => announcements.filter((entry) => entry.status === "scheduled").length,
    [announcements],
  );

  const isChatQuiet = chatClosed(new Date(now));
  const guestCount = arrivals ? Math.max(0, arrivals.total - arrivals.registered) : 0;
  const weekGuests = arrivals ? Math.max(0, arrivals.weekTotal - arrivals.weekRegistered) : 0;
  const activeShare = accountTotal > 0 ? percent(recentActive / accountTotal) : "0%";
  const pushShare = accountTotal > 0 ? percent(Math.min(1, deviceCount / accountTotal)) : "0%";

  const kpis = useMemo<AdminStatItem[]>(() => {
    const items: AdminStatItem[] = [
      {
        label: "Accounts",
        value: accountTotal,
        detail: `${recentActive.toLocaleString("en-US")} active 7d (${activeShare})`,
        onClick: () => filterRidersByActivity("week"),
      },
      {
        label: "Guests",
        value: guestCount,
        detail: `${weekGuests.toLocaleString("en-US")} new this week`,
        emphasis: "accent",
        onClick: () => openTab("growth"),
      },
      {
        label: "Alerts & alarms",
        value: alertSummary.total + scheduleSummary.total,
        detail: `${alertSummary.total} alerts (${alertSummary.below} under), ${scheduleSummary.enabled} alarms on`,
        onClick: () => openTab("crossings"),
      },
      {
        label: "Push devices",
        value: deviceCount,
        detail: `${pushShare} of accounts reachable`,
        onClick: () => openTab("broadcasts"),
      },
    ];

    if (flaggedChatCount > 0) {
      items.push({
        label: "Flagged chat",
        value: flaggedChatCount,
        detail: "Reported or hidden posts",
        emphasis: "danger",
        onClick: () => openCrossings({ chatFilter: "flagged", focusChat: true }),
      });
    } else if (liveBorder) {
      items.push({
        label: "Heavy waits",
        value: liveBorder.slow,
        detail: `${liveBorder.clear} clear, ${liveBorder.busy} moderate`,
        onClick: () => openTab("map"),
      });
    }

    return items;
  }, [
    accountTotal,
    recentActive,
    activeShare,
    guestCount,
    weekGuests,
    alertSummary,
    scheduleSummary,
    deviceCount,
    pushShare,
    flaggedChatCount,
    liveBorder,
    filterRidersByActivity,
    openTab,
    openCrossings,
  ]);

  const funnelRows = useMemo(() => funnelWithStepRates(funnel), [funnel]);
  const liveReported = liveBorder ? liveBorder.clear + liveBorder.busy + liveBorder.slow : 0;

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {/* Actionable KPI Strip */}
      <AdminStatStrip items={kpis} columns={kpis.length >= 5 ? 5 : 4} />

      {/* Live System & Operations Strip */}
      <div className="grid min-w-0 gap-3 md:grid-cols-3">
        {/* CBP Feed Health */}
        <AdminSurface className="flex flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl",
                  feed ? "bg-surface-strong text-foreground" : "bg-danger/12 text-danger",
                )}
              >
                <SignalIcon size={16} className="flex items-center" aria-hidden />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-foreground">CBP wait feed</p>
                <p className="text-[12px] text-muted tabular-nums">
                  {feed ? `Updated ${formatAgo(feed.fetchedAt, now)}` : "Feed unreachable"}
                </p>
              </div>
            </div>
            <AdminBadge tone={feed ? "default" : "danger"}>
              {feed ? `${feed.ports} ports` : "Offline"}
            </AdminBadge>
          </div>

          {liveBorder && liveReported > 0 && (
            <div className="mt-4">
              <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong" aria-hidden>
                {liveBorder.clear > 0 && (
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${(liveBorder.clear / liveReported) * 100}%` }}
                  />
                )}
                {liveBorder.busy > 0 && (
                  <div
                    className="h-full bg-amber-500"
                    style={{ width: `${(liveBorder.busy / liveReported) * 100}%` }}
                  />
                )}
                {liveBorder.slow > 0 && (
                  <div
                    className="h-full bg-rose-500"
                    style={{ width: `${(liveBorder.slow / liveReported) * 100}%` }}
                  />
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                  {liveBorder.clear} clear
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
                  {liveBorder.busy} moderate
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-rose-500" aria-hidden />
                  {liveBorder.slow} heavy
                </span>
              </div>
            </div>
          )}
        </AdminSurface>

        {/* Check-in Chat Status */}
        <AdminSurface className="flex flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl",
                  flaggedChatCount > 0 ? "bg-danger/12 text-danger" : "bg-surface-strong text-foreground",
                )}
              >
                <ChatBubbleLeftRightIcon size={16} className="flex items-center" aria-hidden />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-foreground">Bridge chat</p>
                <p className="text-[12px] text-muted">
                  {isChatQuiet ? "Quiet hours (10 PM - 4 AM CT)" : "Open for rider check-ins"}
                </p>
              </div>
            </div>
            <AdminBadge tone={flaggedChatCount > 0 ? "danger" : "default"}>
              {flaggedChatCount > 0 ? `${flaggedChatCount} flagged` : isChatQuiet ? "Quiet" : "Open"}
            </AdminBadge>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 text-[12px]">
            <span className="text-muted tabular-nums">
              {plural(chatMessages, "message", "messages")} across {plural(chatBridges, "bridge", "bridges")}
            </span>
            <button
              type="button"
              onClick={() =>
                openCrossings({
                  chatFilter: flaggedChatCount > 0 ? "flagged" : "all",
                  focusChat: true,
                })
              }
              className="inline-flex shrink-0 items-center gap-1 font-medium text-accent hover:underline"
            >
              {flaggedChatCount > 0 ? "Review" : "Inspect"}
              <ChevronRightIcon size={14} className="flex items-center" aria-hidden />
            </button>
          </div>
        </AdminSurface>

        {/* In-App Broadcast Status */}
        <AdminSurface className="flex flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-xl",
                  activeAnnouncement ? "bg-accent/12 text-accent" : "bg-surface-strong text-foreground",
                )}
              >
                <MegaphoneIcon size={16} className="flex items-center" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground">In-app notice</p>
                <p className="truncate text-[12px] text-muted">
                  {activeAnnouncement ? activeAnnouncement.title : "No active banner or modal"}
                </p>
              </div>
            </div>
            <AdminBadge tone={activeAnnouncement ? "accent" : "default"}>
              {activeAnnouncement
                ? activeAnnouncement.surface === "banner"
                  ? "Live banner"
                  : "Live modal"
                : scheduledAnnouncements > 0
                  ? `${scheduledAnnouncements} queued`
                  : "Idle"}
            </AdminBadge>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 text-[12px]">
            <span className="text-muted tabular-nums">
              {scheduledAnnouncements > 0
                ? `${plural(scheduledAnnouncements, "scheduled", "scheduled")} in queue`
                : `${deviceCount.toLocaleString("en-US")} push devices ready`}
            </span>
            <button
              type="button"
              onClick={() => openTab("broadcasts")}
              className="inline-flex shrink-0 items-center gap-1 font-medium text-accent hover:underline"
            >
              {activeAnnouncement ? "Manage" : "Compose"}
              <ChevronRightIcon size={14} className="flex items-center" aria-hidden />
            </button>
          </div>
        </AdminSurface>
      </div>

      {/* App Opens Chart */}
      <AdminSection
        title="App opens"
        hint="Every entry into Border Time, combining signed-in accounts and guest browsers. Press or drag across bars to inspect any single Central day."
      >
        <AppOpens initial={opens} now={now} />
      </AdminSection>

      {/* 2-Column Operational Split: Live Congested Bridges + Rider Funnel */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AdminSection
            title="Longest waits right now"
            hint="Top live CBP delays paired with how many riders saved or watch each bridge."
            action={
              <button
                type="button"
                onClick={() => openTab("map")}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-surface-strong/60"
              >
                Open map
                <ChevronRightIcon size={14} className="flex items-center text-muted" aria-hidden />
              </button>
            }
          >
            {!liveBorder || liveBorder.busiest.length === 0 ? (
              <AdminEmpty
                icon={<SignalIcon size={20} className="flex items-center" aria-hidden />}
                title="No live wait readings available"
                detail="Wait times appear here as soon as the CBP feed returns active ports."
              />
            ) : (
              <AdminSurface>
                <ul className="divide-y divide-line">
                  {liveBorder.busiest.map((port) => (
                    <li key={port.portNumber}>
                      <button
                        type="button"
                        onClick={() => openCrossings({ query: port.title })}
                        className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={cn("size-2 shrink-0 rounded-full", TONE_DOT[port.tone])} aria-hidden />
                            <p className="truncate text-[14px] font-medium text-foreground">{port.title}</p>
                            <span className="hidden truncate text-[12px] text-muted sm:inline">{port.city}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-4 text-[12px] text-muted tabular-nums">
                            <span>{port.saved.toLocaleString("en-US")} saved</span>
                            <span>{port.watching.toLocaleString("en-US")} watching</span>
                            {port.lanesOpen !== null && (
                              <span>
                                {port.lanesOpen}
                                {port.maxLanes ? `/${port.maxLanes}` : ""} lanes open
                              </span>
                            )}
                            {port.chatMessages > 0 && <span>{port.chatMessages} chat</span>}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[16px] font-bold text-foreground tabular-nums">
                            {port.waitMinutes} min
                          </span>
                          <ChevronRightIcon
                            size={16}
                            aria-hidden
                            className="flex items-center text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                          />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </AdminSurface>
            )}
          </AdminSection>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <AdminSection
            title="Rider journey"
            hint={`${recentActive.toLocaleString("en-US")} active in the last 7 days, ${idleAccounts.toLocaleString("en-US")} idle. Select any step to filter riders.`}
          >
            <AdminSurface>
              <ol className="divide-y divide-line">
                {funnelRows.map((step) => {
                  const clickable = step.key !== "joined";
                  const row = (
                    <>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-[13px] font-medium text-foreground">{step.label}</span>
                        <span className="shrink-0 text-[13px] font-semibold text-foreground tabular-nums">
                          {step.count.toLocaleString("en-US")}
                          <span className="ml-1.5 text-[12px] font-normal text-muted">{percent(step.share)}</span>
                        </span>
                      </div>
                      <AdminMeterBar
                        share={step.share}
                        tone={step.key === "notified" || step.key === "watching" ? "accent" : "foreground"}
                        className="mt-2"
                      />
                    </>
                  );

                  return (
                    <li key={step.key}>
                      {clickable ? (
                        <button
                          type="button"
                          onClick={() => filterRidersByStep(step.key as StepKey)}
                          className="block w-full px-4 py-3 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                        >
                          {row}
                        </button>
                      ) : (
                        <div className="px-4 py-3">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </AdminSurface>
          </AdminSection>
        </div>
      </div>
    </div>
  );
}
