"use client";

import {
  AdminDisclosure,
  AdminSearchInput,
  AdminSegmentedControl,
} from "@/components/admin/admin-controls";
import {
  AdminBadge,
  AdminEmpty,
  AdminStatStrip,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { useAdminNav } from "@/components/admin/admin-shell";
import {
  ACCOUNT_SORT,
  accountLocationUrl,
  DEFAULT_ACCOUNT_FILTER,
  formatAccountLocation,
  listedAccounts,
  sortedAccounts,
  STEP_LABEL,
  STEPS,
  type AccountFilter,
  type AccountSort,
  type Connected,
} from "@/lib/admin-insights";
import { formatAgo, formatMoment } from "@/lib/admin-time";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { REFERRAL_LABEL, REFERRALS } from "@/lib/referral";
import { AdjustmentsHorizontalIcon } from "@heroicons-animated/react/adjustments-horizontal";
import { ArrowTopRightOnSquareIcon } from "@heroicons-animated/react/arrow-top-right-on-square";
import { BellIcon } from "@heroicons-animated/react/bell";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { ChevronRightIcon } from "@heroicons-animated/react/chevron-right";
import { MapPinIcon } from "@heroicons-animated/react/map-pin";
import { UsersIcon } from "@heroicons-animated/react/users";
import { useEffect, useId, useMemo, useRef, useState } from "react";

const ACTIVITY: { value: AccountFilter["activity"]; label: string }[] = [
  { value: "all", label: "Everyone" },
  { value: "week", label: "Active 7d" },
  { value: "idle", label: "Idle" },
];

const SOURCE: { value: AccountFilter["source"]; label: string }[] = [
  { value: "any", label: "Any" },
  ...REFERRALS.map((key) => ({ value: key, label: REFERRAL_LABEL[key] })),
  { value: "choosing", label: "Still choosing" },
  { value: "unknown", label: "Before prompt" },
];

const LOCALE: { value: AccountFilter["locale"]; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "unset", label: "Not chosen" },
];

const INVITE: { value: AccountFilter["invite"]; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "brought", label: "Brought someone" },
  { value: "invited", label: "Came from invite" },
];

const REACHED: { value: AccountFilter["step"]; label: string }[] = [
  { value: "any", label: "Any" },
  ...STEPS.map((key) => ({ value: key, label: STEP_LABEL[key] })),
];

const FILTER_GROUPS = [
  { key: "source", options: SOURCE },
  { key: "locale", options: LOCALE },
  { key: "invite", options: INVITE },
  { key: "step", options: REACHED },
] as const;

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function extraActiveChoices(filter: AccountFilter): string[] {
  return FILTER_GROUPS.flatMap((group) => {
    if (filter[group.key] === DEFAULT_ACCOUNT_FILTER[group.key]) return [];
    const label = group.options.find((option) => option.value === filter[group.key])?.label;
    return label ? [label] : [];
  });
}

function FilterRow<K extends keyof AccountFilter>({
  name,
  label,
  options,
  filter,
  accounts,
  query,
  now,
  onPick,
}: {
  name: K;
  label: string;
  options: readonly { value: AccountFilter[K]; label: string }[];
  filter: AccountFilter;
  accounts: Connected[];
  query: string;
  now: number;
  onPick: <Key extends keyof AccountFilter>(key: Key, value: AccountFilter[Key]) => void;
}) {
  return (
    <div>
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {options.map((option) => {
          const selected = option.value === filter[name];
          const count = listedAccounts(accounts, query, { ...filter, [name]: option.value }, now).length;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onPick(name, option.value)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium whitespace-nowrap transition-transform duration-100 active:scale-[0.97]",
                selected
                  ? "bg-foreground text-background"
                  : "border border-line bg-background text-foreground hover:bg-surface-strong/50",
              )}
            >
              <span>{option.label}</span>
              <span className={cn("tabular-nums", selected ? "opacity-75" : "text-muted")}>
                {count.toLocaleString("en-US")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PAGE = 25;

export function AccountList({
  accounts,
  accountTotal,
  now,
  portLabels,
  campaignNames,
}: {
  accounts: Connected[];
  accountTotal?: number;
  now: number;
  portLabels: Record<string, string>;
  campaignNames: Record<string, string>;
}) {
  const { ridersIntent } = useAdminNav();
  const byId = useMemo(() => new Map(accounts.map((account) => [account.id, account])), [accounts]);
  const initialFocusId =
    ridersIntent?.accountId && byId.has(ridersIntent.accountId) ? ridersIntent.accountId : null;

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AccountFilter>(() => ({
    ...DEFAULT_ACCOUNT_FILTER,
    ...(ridersIntent?.step ? { step: ridersIntent.step } : {}),
    ...(ridersIntent?.activity ? { activity: ridersIntent.activity } : {}),
  }));
  const [sort, setSort] = useState<AccountSort>("active");
  const [limit, setLimit] = useState(() => (initialFocusId ? accounts.length : PAGE));
  const [filtersOpen, setFiltersOpen] = useState(() => Boolean(ridersIntent?.step));
  const [open, setOpen] = useState<string | null>(() => initialFocusId);
  const jump = useRef<string | null>(initialFocusId);
  const panelId = useId();

  const summary = useMemo(() => {
    const weekCutoff = new Date(now - 7 * 86_400_000).toISOString();
    let activeWeek = 0;
    let withPush = 0;
    let withLocation = 0;
    for (const account of accounts) {
      if ((account.lastActive ?? "") >= weekCutoff) activeWeek += 1;
      if (account.devices > 0) withPush += 1;
      if (account.location) withLocation += 1;
    }
    return { activeWeek, withPush, withLocation };
  }, [accounts, now]);

  const ordered = useMemo(() => sortedAccounts(accounts, sort), [accounts, sort]);
  const shown = useMemo(() => listedAccounts(ordered, query, filter, now), [ordered, query, filter, now]);
  const page = shown.slice(0, limit);
  const remaining = shown.length - page.length;
  const extraChosen = extraActiveChoices(filter);
  const narrowed =
    query.trim().length > 0 ||
    filter.activity !== "all" ||
    extraChosen.length > 0;

  useEffect(() => {
    const id = jump.current;
    if (!id) return;
    jump.current = null;
    const timer = window.setTimeout(() => {
      document.getElementById(`account-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, shown]);

  function go(id: string) {
    if (!byId.has(id)) return;
    haptic("selection");
    jump.current = id;
    setLimit(accounts.length);
    setQuery("");
    setFilter(DEFAULT_ACCOUNT_FILTER);
    setOpen(id);
  }

  function clear() {
    haptic("light");
    setLimit(PAGE);
    setQuery("");
    setFilter(DEFAULT_ACCOUNT_FILTER);
  }

  function pick<K extends keyof AccountFilter>(key: K, value: AccountFilter[K]) {
    if (filter[key] === value) return;
    haptic("selection");
    setLimit(PAGE);
    setFilter({ ...filter, [key]: value });
  }

  const totalCount = accountTotal ?? accounts.length;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <AdminStatStrip
        columns={4}
        items={[
          {
            label: "Total riders",
            value: totalCount,
            detail: "Signed-in profiles",
          },
          {
            label: "Active this week",
            value: summary.activeWeek,
            detail:
              accounts.length > 0
                ? `${Math.round((summary.activeWeek / accounts.length) * 100)}% of loaded accounts`
                : "Seen in last 7 days",
            emphasis: "accent",
          },
          {
            label: "Push enabled",
            value: summary.withPush,
            detail: "Accounts with at least 1 device",
          },
          {
            label: "Shared location",
            value: summary.withLocation,
            detail: "Used GPS during onboarding",
          },
        ]}
      />

      {/* Search, Activity Segment, Sort, and Multi-Facet Filter Bar */}
      <AdminSurface className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <AdminSearchInput
              value={query}
              onChange={(next) => {
                setLimit(PAGE);
                setQuery(next);
              }}
              placeholder="Search rider name or email"
              ariaLabel="Search accounts"
              className="flex-1"
            />
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls={panelId}
              onClick={() => {
                haptic("light");
                setFiltersOpen((value) => !value);
              }}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 text-[13px] font-medium whitespace-nowrap transition-transform duration-100 active:scale-[0.97]",
                filtersOpen || extraChosen.length > 0
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-background text-foreground hover:bg-surface-strong/50",
              )}
            >
              <AdjustmentsHorizontalIcon size={16} className="flex items-center" aria-hidden />
              <span>Filters{extraChosen.length > 0 ? ` (${extraChosen.length})` : ""}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminSegmentedControl
              label="Activity filter"
              size="sm"
              value={filter.activity}
              onChange={(next) => pick("activity", next)}
              options={ACTIVITY.map((opt) => ({ id: opt.value, label: opt.label }))}
            />
            <AdminSegmentedControl
              label="Sort riders"
              size="sm"
              value={sort}
              onChange={(next) => {
                setLimit(PAGE);
                setSort(next);
              }}
              options={ACCOUNT_SORT.map((opt) => ({ id: opt.value, label: opt.label }))}
            />
          </div>
        </div>

        <AdminDisclosure open={filtersOpen}>
          <div id={panelId} className="mt-4 flex flex-col gap-4 border-t border-line pt-4">
            <FilterRow name="source" label="Found us" options={SOURCE} filter={filter} accounts={accounts} query={query} now={now} onPick={pick} />
            <FilterRow name="locale" label="Language" options={LOCALE} filter={filter} accounts={accounts} query={query} now={now} onPick={pick} />
            <FilterRow name="invite" label="Invites" options={INVITE} filter={filter} accounts={accounts} query={query} now={now} onPick={pick} />
            <FilterRow name="step" label="Journey step reached" options={REACHED} filter={filter} accounts={accounts} query={query} now={now} onPick={pick} />
          </div>
        </AdminDisclosure>
      </AdminSurface>

      {/* Result Count & Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-[13px] text-muted tabular-nums">
          Showing {plural(shown.length, "rider", "riders")}
          {shown.length !== accounts.length ? ` of ${accounts.length.toLocaleString("en-US")}` : ""}
          {extraChosen.length > 0 ? ` (${extraChosen.join(", ")})` : ""}
        </p>
        {narrowed && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex h-8 items-center rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-surface-strong"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Rider List */}
      {shown.length === 0 ? (
        <AdminEmpty
          icon={<UsersIcon size={20} className="flex items-center" aria-hidden />}
          title="No riders match those filters"
          detail="Try clearing your search or broadening one of the filter groups."
        />
      ) : (
        <AdminSurface>
          <ul className="divide-y divide-line">
            {page.map((account) => {
              const expanded = open === account.id;
              return (
                <li key={account.id} id={`account-${account.id}`}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => {
                      haptic("selection");
                      setOpen(expanded ? null : account.id);
                    }}
                    className="group flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        aria-hidden
                        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-strong text-[12px] font-semibold text-foreground"
                      >
                        {initialsOf(account.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ChevronRightIcon
                            size={14}
                            aria-hidden
                            className={cn(
                              "flex shrink-0 items-center text-muted transition-transform duration-200 ease-out motion-reduce:transition-none",
                              expanded && "rotate-90 text-foreground",
                            )}
                          />
                          <p className="truncate text-[14px] font-semibold text-foreground">{account.name}</p>
                          {account.locale && (
                            <span className="rounded-full bg-surface-strong px-1.5 py-0.5 text-[10px] font-semibold text-muted uppercase">
                              {account.locale}
                            </span>
                          )}
                          {account.devices > 0 && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full bg-accent/12 px-1.5 py-0.5 text-[10px] font-medium text-accent"
                              title={`${account.devices} push ${account.devices === 1 ? "device" : "devices"}`}
                            >
                              <BellIcon size={12} className="flex items-center" aria-hidden />
                              Push
                            </span>
                          )}
                          {account.location && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded-full border border-line bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted"
                              title={formatAccountLocation(account.location)}
                            >
                              <MapPinIcon size={12} className="flex items-center" aria-hidden />
                              GPS
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 truncate text-[12px] text-muted">{account.email}</p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <div
                            className="flex gap-1"
                            role="img"
                            aria-label={`${account.depth} of ${STEPS.length} journey steps reached`}
                          >
                            {STEPS.map((key) => (
                              <span
                                key={key}
                                title={STEP_LABEL[key]}
                                className={cn(
                                  "h-1.5 w-5 rounded-full",
                                  account.steps[key] ? "bg-foreground" : "bg-surface-strong",
                                )}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] text-muted tabular-nums">
                            {account.saved} saved, {account.opens} opens
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right text-[12px] text-muted tabular-nums">
                      <p className="font-medium text-foreground" title={formatMoment(account.lastActive, now)}>
                        {account.lastActive ? formatAgo(account.lastActive, now) : "Never active"}
                      </p>
                      <p className="mt-0.5" title={formatMoment(account.joinedAt, now)}>
                        Joined {formatAgo(account.joinedAt, now)}
                      </p>
                    </div>
                  </button>

                  <AdminDisclosure open={expanded}>
                    <div className="border-t border-line bg-background/60 px-4 py-4 sm:px-6">
                      {/* Rider Metrics Grid */}
                      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {(
                          [
                            ["Days opened", account.days.toLocaleString("en-US")],
                            ["Streak", `${account.streak.current} now / ${account.streak.longest} best`],
                            ["Saved bridges", `${account.saved} (${account.pins} cities)`],
                            ["Alerts & alarms", `${account.alerts} alerts, ${account.alarmsOn}/${account.alarms} on`],
                            ["Push devices", String(account.devices)],
                            ["Ask questions", String(account.questions)],
                            ["Bridge opens", account.opens.toLocaleString("en-US")],
                            [
                              "Language",
                              account.locale === "es"
                                ? "Spanish"
                                : account.locale === "en"
                                  ? "English"
                                  : "Not chosen",
                            ],
                          ] as const
                        ).map(([label, value]) => (
                          <div key={label} className="rounded-2xl border border-line bg-surface px-3 py-2.5">
                            <dt className="text-[11px] font-medium text-muted">{label}</dt>
                            <dd className="mt-1 text-[14px] font-semibold text-foreground tabular-nums">
                              {value}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {/* Two-column Detail: Bridges & Attribution vs Journey Checklist */}
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div className="flex flex-col gap-3">
                          <div className="rounded-2xl border border-line bg-surface p-3.5">
                            <p className="text-[12px] font-medium text-muted">Most-opened crossings</p>
                            {account.topBridges.length === 0 ? (
                              <p className="mt-1.5 text-[13px] text-muted">No crossing opened yet.</p>
                            ) : (
                              <ul className="mt-2 divide-y divide-line">
                                {account.topBridges.map((bridge) => (
                                  <li
                                    key={bridge.portNumber}
                                    className="flex items-baseline justify-between gap-3 py-1.5 text-[13px] first:pt-0 last:pb-0"
                                  >
                                    <span className="min-w-0 truncate font-medium text-foreground">
                                      {portLabels[bridge.portNumber] ?? bridge.portNumber}
                                    </span>
                                    <span className="shrink-0 text-[12px] text-muted tabular-nums">
                                      {plural(bridge.opens, "open", "opens")}
                                      {bridge.lastOpenedAt ? `, ${formatAgo(bridge.lastOpenedAt, now)}` : ""}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="rounded-2xl border border-line bg-surface p-3.5 text-[13px]">
                            <p className="text-[12px] font-medium text-muted">Attribution & location</p>
                            <div className="mt-2 space-y-1.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-muted">Location</span>
                                {account.location ? (
                                  <a
                                    href={accountLocationUrl(account.location)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline tabular-nums"
                                  >
                                    <span>{formatAccountLocation(account.location)}</span>
                                    <ArrowTopRightOnSquareIcon size={14} className="flex items-center" aria-hidden />
                                  </a>
                                ) : (
                                  <span className="text-muted">Not shared</span>
                                )}
                              </div>

                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-muted">Found us</span>
                                <span className="font-medium text-foreground">
                                  {account.source
                                    ? REFERRAL_LABEL[account.source]
                                    : account.sourceState === "choosing"
                                      ? "Still choosing"
                                      : "Joined before prompt"}
                                </span>
                              </div>

                              {account.campaign && (
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-muted">Campaign</span>
                                  <AdminBadge tone="accent">
                                    {campaignNames[account.campaign] ?? account.campaign}
                                  </AdminBadge>
                                </div>
                              )}

                              {account.invitedBy && (
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="text-muted">Invited by</span>
                                  <button
                                    type="button"
                                    onClick={() => go(account.invitedBy!.id)}
                                    className="font-medium text-accent hover:underline"
                                  >
                                    {account.invitedBy.name}
                                  </button>
                                </div>
                              )}
                            </div>

                            {account.invited.length > 0 && (
                              <div className="mt-3 border-t border-line pt-3">
                                <p className="text-[12px] text-muted">
                                  Brought {plural(account.invited.length, "rider", "riders")}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {account.invited.map((child) => (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => go(child.id)}
                                      className="inline-flex h-7 max-w-full items-center rounded-full border border-line bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                                    >
                                      <span className="truncate">{child.name}</span>
                                      {!child.activated && <span className="ml-1 text-muted">(idle)</span>}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Journey Checklist */}
                        <div className="rounded-2xl border border-line bg-surface p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-medium text-muted">Journey milestones</p>
                            <AdminBadge tone={account.depth >= 4 ? "accent" : "default"}>
                              {account.depth} / {STEPS.length}
                            </AdminBadge>
                          </div>
                          <ul className="mt-2.5 space-y-2">
                            {STEPS.map((key) => {
                              const done = account.steps[key];
                              return (
                                <li
                                  key={key}
                                  className={cn(
                                    "flex items-center gap-2 text-[13px]",
                                    done ? "font-medium text-foreground" : "text-muted",
                                  )}
                                >
                                  <CheckCircleIcon
                                    size={16}
                                    aria-hidden
                                    className={cn(
                                      "flex shrink-0 items-center",
                                      done ? "text-accent" : "text-muted/35",
                                    )}
                                  />
                                  <span>{STEP_LABEL[key]}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </AdminDisclosure>
                </li>
              );
            })}
          </ul>

          {remaining > 0 && (
            <div className="border-t border-line">
              <button
                type="button"
                onClick={() => {
                  haptic("light");
                  setLimit(limit + PAGE);
                }}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-strong/40 active:bg-surface-strong"
              >
                <span>Show {Math.min(PAGE, remaining)} more</span>
                <span className="font-normal text-muted tabular-nums">
                  ({remaining.toLocaleString("en-US")} remaining)
                </span>
              </button>
            </div>
          )}
        </AdminSurface>
      )}

      {totalCount > accounts.length && (
        <p className="px-1 text-[12px] text-muted tabular-nums">
          Showing the latest {accounts.length.toLocaleString("en-US")} of{" "}
          {totalCount.toLocaleString("en-US")} accounts.
        </p>
      )}
    </div>
  );
}
