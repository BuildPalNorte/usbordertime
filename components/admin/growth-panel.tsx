"use client";

import { AdminExpandButton } from "@/components/admin/admin-controls";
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
import { Campaigns } from "@/components/admin/campaigns";
import { GrowthChart } from "@/components/admin/growth-chart";
import type { GrowthDay, InviterRow, SourceRow } from "@/lib/admin-insights";
import type { Campaign } from "@/lib/campaign";
import type { Arrivals } from "@/lib/visitor.server";
import { ArrowTrendingUpIcon } from "@heroicons-animated/react/arrow-trending-up";
import { UserPlusIcon } from "@heroicons-animated/react/user-plus";
import { UsersIcon } from "@heroicons-animated/react/users";
import { useMemo, useState } from "react";

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function GrowthPanel({
  arrivals,
  growth,
  before,
  guestsBefore,
  sources,
  inviters,
  campaigns,
  now,
}: {
  arrivals: Arrivals | null;
  growth: GrowthDay[];
  before: number;
  guestsBefore: number;
  sources: SourceRow[];
  inviters: InviterRow[];
  campaigns: Campaign[];
  now: number;
}) {
  const { focusAccount } = useAdminNav();
  const [showAllSources, setShowAllSources] = useState(false);
  const [showAllInviters, setShowAllInviters] = useState(false);

  const totalInvited = useMemo(
    () => inviters.reduce((sum, row) => sum + row.invited.length, 0),
    [inviters],
  );
  const totalInvitedActivated = useMemo(
    () => inviters.reduce((sum, row) => sum + row.activated, 0),
    [inviters],
  );
  const campaignUsers = useMemo(
    () => campaigns.reduce((sum, row) => sum + row.users, 0),
    [campaigns],
  );
  const campaignOpens = useMemo(
    () => campaigns.reduce((sum, row) => sum + row.opened, 0),
    [campaigns],
  );

  const allTimeConversion =
    arrivals && arrivals.total > 0 ? arrivals.registered / arrivals.total : 0;
  const weekConversion =
    arrivals && arrivals.weekTotal > 0 ? arrivals.weekRegistered / arrivals.weekTotal : 0;

  const peakSource = Math.max(1, ...sources.map((row) => row.accounts));
  const shownSources = showAllSources || sources.length <= 8 ? sources : sources.slice(0, 8);
  const shownInviters = showAllInviters || inviters.length <= 8 ? inviters : inviters.slice(0, 8);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <AdminStatStrip
        columns={4}
        items={[
          {
            label: "Total arrivals",
            value: arrivals ? arrivals.total : 0,
            detail: arrivals
              ? `${arrivals.weekTotal.toLocaleString("en-US")} browsers in last 7d`
              : "No arrival data yet",
          },
          {
            label: "Sign-in rate",
            value: arrivals && arrivals.total > 0 ? percent(allTimeConversion) : "0%",
            detail: arrivals
              ? `${percent(weekConversion)} in last 7 days`
              : "Arrivals to signed-in profile",
            emphasis: "accent",
          },
          {
            label: "Campaign sign-ups",
            value: campaignUsers,
            detail: `${campaignOpens.toLocaleString("en-US")} opens across ${plural(campaigns.length, "link", "links")}`,
          },
          {
            label: "Peer invites",
            value: totalInvited,
            detail:
              totalInvited > 0
                ? `${totalInvitedActivated} set up crossings (${percent(totalInvitedActivated / totalInvited)})`
                : "From shared bridge links",
          },
        ]}
      />

      {/* Growth Chart + Arrivals Conversion */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AdminSection
            title="Daily growth"
            hint="New signed-in accounts and new guest browsers per Central day. Drag across bars to read running totals."
          >
            <GrowthChart
              days={growth}
              before={before}
              guestsBefore={guestsBefore}
              now={now}
            />
          </AdminSection>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <AdminSection
            title="Arrivals conversion"
            hint="Browsers that landed on Border Time and how many went on to create an account."
          >
            {arrivals === null || arrivals.total === 0 ? (
              <AdminEmpty
                icon={<ArrowTrendingUpIcon size={20} className="flex items-center" aria-hidden />}
                title="No arrivals recorded yet"
                detail="Unique browser arrivals appear here once visitors open the app."
              />
            ) : (
              <AdminSurface className="divide-y divide-line">
                {(
                  [
                    {
                      label: "All time",
                      total: arrivals.total,
                      registered: arrivals.registered,
                    },
                    {
                      label: "Last 7 days",
                      total: arrivals.weekTotal,
                      registered: arrivals.weekRegistered,
                    },
                  ] as const
                ).map((period) => {
                  const rate = period.total > 0 ? period.registered / period.total : 0;
                  const guests = Math.max(0, period.total - period.registered);
                  return (
                    <div key={period.label} className="p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-[14px] font-semibold text-foreground">{period.label}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-[18px] font-bold text-foreground tabular-nums">
                            {period.total.toLocaleString("en-US")}
                          </span>
                          <AdminBadge tone="accent">{percent(rate)} signed in</AdminBadge>
                        </div>
                      </div>
                      <AdminSplitBar
                        className="mt-3.5"
                        segments={[
                          {
                            label: "Signed in",
                            value: period.registered,
                            tone: "foreground",
                          },
                          {
                            label: "Guest only",
                            value: guests,
                            tone: "accent",
                          },
                        ]}
                      />
                    </div>
                  );
                })}
              </AdminSurface>
            )}
          </AdminSection>
        </div>
      </div>

      {/* Campaigns Manager */}
      <Campaigns initial={campaigns} now={now} />

      {/* Attribution Sources & Peer Inviters */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <AdminSection
          title="Where riders came from"
          hint="Onboarding referral answers paired with retention and crossing setup."
        >
          {sources.length === 0 ? (
            <AdminEmpty
              icon={<UsersIcon size={20} className="flex items-center" aria-hidden />}
              title="No referral sources yet"
              detail="Answers appear here as new accounts complete the welcome prompt."
            />
          ) : (
            <AdminSurface>
              <ul className="divide-y divide-line">
                {shownSources.map((source) => {
                  const returnRate = source.accounts > 0 ? source.returned / source.accounts : 0;
                  const setupRate = source.accounts > 0 ? source.activated / source.accounts : 0;
                  return (
                    <li key={source.key} className="px-4 py-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[14px] font-medium text-foreground">{source.label}</p>
                        <p className="shrink-0 text-[15px] font-semibold text-foreground tabular-nums">
                          {source.accounts.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted tabular-nums">
                        <span>{source.returned} returned ({percent(returnRate)})</span>
                        <span>{source.activated} set up ({percent(setupRate)})</span>
                        <span>{source.avgDays} avg days</span>
                      </div>
                      <AdminMeterBar
                        share={source.accounts / peakSource}
                        tone={returnRate >= 0.4 ? "accent" : "foreground"}
                        className="mt-2"
                      />
                    </li>
                  );
                })}
              </ul>
              {sources.length > 8 && (
                <AdminExpandButton
                  expanded={showAllSources}
                  total={sources.length}
                  noun="sources"
                  onToggle={() => setShowAllSources((value) => !value)}
                />
              )}
            </AdminSurface>
          )}
        </AdminSection>

        <AdminSection
          title="Top inviters"
          hint="Riders who brought new accounts via shared bridge links. Select any person to inspect their account."
        >
          {inviters.length === 0 ? (
            <AdminEmpty
              icon={<UserPlusIcon size={20} className="flex items-center" aria-hidden />}
              title="No peer invites yet"
              detail="When a rider shares a crossing link and someone signs in, the inviter shows up here."
            />
          ) : (
            <AdminSurface>
              <ul className="divide-y divide-line">
                {shownInviters.map((inviter) => (
                  <li key={inviter.id} className="px-4 py-3.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => focusAccount(inviter.id)}
                        className="min-w-0 truncate text-left text-[14px] font-medium text-foreground hover:text-accent hover:underline"
                      >
                        {inviter.name}
                      </button>
                      <AdminBadge tone="accent">
                        {plural(inviter.invited.length, "invite", "invites")}
                      </AdminBadge>
                    </div>
                    <p className="mt-1 text-[12px] text-muted tabular-nums">
                      {inviter.activated} of {inviter.invited.length} set up crossings
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {inviter.invited.slice(0, 5).map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => focusAccount(child.id)}
                          className="inline-flex h-7 max-w-full items-center rounded-full border border-line bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                        >
                          <span className="truncate">{child.name}</span>
                          {!child.activated && <span className="ml-1 text-muted">(idle)</span>}
                        </button>
                      ))}
                      {inviter.invited.length > 5 && (
                        <span className="inline-flex h-7 items-center px-1 text-[12px] text-muted">
                          +{inviter.invited.length - 5} more
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {inviters.length > 8 && (
                <AdminExpandButton
                  expanded={showAllInviters}
                  total={inviters.length}
                  noun="inviters"
                  onToggle={() => setShowAllInviters((value) => !value)}
                />
              )}
            </AdminSurface>
          )}
        </AdminSection>
      </div>
    </div>
  );
}
