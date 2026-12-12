"use client";

import { AdminSegmentedControl } from "@/components/admin/admin-controls";
import { AdminSurface } from "@/components/admin/admin-primitives";
import { centralDay, formatDay } from "@/lib/admin-time";
import {
  matchingOpenRange,
  OPEN_RANGES,
  openRangeIssue,
  parseAppOpens,
  recentOpenRange,
  type AppOpens as AppOpensData,
  type OpenRangeId,
} from "@/lib/app-opens";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

function countLabel(count: number, one: string, many: string): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

/**
 * Unique accounts and every app open in a Central-time span. Starts on the last 7 days.
 * Changing the span reads that window from the server so unique accounts are deduplicated across the whole range.
 */
export function AppOpens({ initial, now }: { initial: AppOpensData | null; now: number }) {
  const today = centralDay(new Date(now));
  const fallback = recentOpenRange(today, 7);
  const [from, setFrom] = useState(initial?.from ?? fallback.from);
  const [to, setTo] = useState(initial?.to ?? fallback.to);
  const [report, setReport] = useState<AppOpensData | null>(initial);
  const [status, setStatus] = useState<"ready" | "loading" | "error">(initial ? "ready" : "error");
  const [notice, setNotice] = useState<string | null>(initial ? null : "Could not read app opens for that span.");
  const [picked, setPicked] = useState<number | null>(null);
  const request = useRef(0);
  const plot = useRef<HTMLDivElement>(null);
  const selected = matchingOpenRange(from, to, today);

  async function load(nextFrom: string, nextTo: string) {
    const issue = openRangeIssue(nextFrom, nextTo);
    if (issue) {
      setNotice(issue);
      setStatus("ready");
      return;
    }
    const id = ++request.current;
    setNotice(null);
    setStatus("loading");
    try {
      const response = await fetch(`/api/admin/opens?from=${nextFrom}&to=${nextTo}`);
      const body: unknown = await response.json().catch(() => null);
      const parsed = parseAppOpens(body);
      if (id !== request.current) return;
      if (!response.ok || !parsed) {
        setStatus("error");
        setNotice("Could not read app opens for that span.");
        return;
      }
      setReport(parsed);
      setPicked(null);
      setStatus("ready");
    } catch {
      if (id !== request.current) return;
      setStatus("error");
      setNotice("Could not read app opens for that span.");
    }
  }

  function choose(id: OpenRangeId) {
    const match = OPEN_RANGES.find((entry) => entry.id === id);
    if (!match) return;
    if (id === selected) return;
    const next = recentOpenRange(today, match.days);
    setFrom(next.from);
    setTo(next.to);
    void load(next.from, next.to);
  }

  function edit(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
    if (!nextFrom || !nextTo) return;
    void load(nextFrom, nextTo);
  }

  const days = report?.days ?? [];
  const length = days.length;
  const index = picked !== null && picked < length ? picked : null;
  const chosen = index === null ? null : days[index];
  const people = chosen ? chosen.people : (report?.people ?? 0);
  const guestPeople = chosen ? (chosen.guestPeople ?? 0) : (report?.guests ?? 0);
  const accountOpens = chosen ? chosen.opens : (report?.opens ?? 0);
  const guestOpens = chosen ? (chosen.guestOpens ?? 0) : (report?.guestOpens ?? 0);
  const opens = accountOpens + guestOpens;
  const peak = Math.max(1, ...days.map((entry) => entry.opens + (entry.guestOpens ?? 0)));
  const gap = length <= 7 ? "gap-2" : length <= 30 ? "gap-[3px]" : "gap-px";
  const ticks = length > 1 ? [0, Math.floor((length - 1) / 2), length - 1] : [];

  function at(event: PointerEvent<HTMLDivElement>) {
    const box = plot.current?.getBoundingClientRect();
    if (!box || box.width === 0 || length === 0) return;
    const next = Math.min(length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * length)));
    if (next !== picked) {
      haptic("selection");
      setPicked(next);
    }
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const step = event.key === "ArrowLeft" ? -1 : 1;
      setPicked(Math.min(length - 1, Math.max(0, (index ?? length - 1) + step)));
    } else if (event.key === "Escape") {
      setPicked(null);
    }
  }

  const rangeLabel = chosen
    ? formatDay(chosen.day, now)
    : `${formatDay(from, now)} to ${to === today ? "today" : formatDay(to, now)}`;

  return (
    <AdminSurface className="p-4 sm:p-5" aria-busy={status === "loading"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <AdminSegmentedControl
          label="App opens range"
          size="sm"
          value={selected ?? "7"}
          onChange={choose}
          options={OPEN_RANGES.map((option) => ({ id: option.id, label: option.label }))}
        />

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <label className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-medium text-muted">From</span>
            <input
              type="date"
              value={from}
              max={to || today}
              onChange={(event) => edit(event.target.value, to)}
              className="h-9 w-full min-w-0 rounded-xl border border-line bg-background px-2.5 text-[13px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 sm:w-auto"
            />
          </label>
          <label className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-medium text-muted">To</span>
            <input
              type="date"
              value={to}
              min={from}
              max={today}
              onChange={(event) => edit(from, event.target.value)}
              className="h-9 w-full min-w-0 rounded-xl border border-line bg-background px-2.5 text-[13px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 sm:w-auto"
            />
          </label>
        </div>
      </div>

      <div
        className={cn("mt-5 transition-opacity duration-150", status === "loading" && "opacity-50")}
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[12px] font-medium text-muted">{chosen ? `Selected day: ${rangeLabel}` : rangeLabel}</p>
          <div className="flex items-center gap-3.5 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-foreground" aria-hidden />
              Accounts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-accent" aria-hidden />
              Guests
            </span>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-3 sm:max-w-lg">
          <div>
            <p className="text-[32px] leading-none font-bold tracking-[-0.04em] text-foreground tabular-nums sm:text-[38px]">
              {opens.toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-[12px] font-medium text-muted">
              {opens === 1 ? "Time opened" : "Times opened"}
            </p>
          </div>
          <div>
            <p className="text-[24px] leading-none font-bold tracking-[-0.03em] text-foreground tabular-nums sm:text-[28px]">
              {people.toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-[12px] text-muted">{people === 1 ? "Unique account" : "Unique accounts"}</p>
          </div>
          <div>
            <p className="text-[24px] leading-none font-bold tracking-[-0.03em] text-accent tabular-nums sm:text-[28px]">
              {guestPeople.toLocaleString("en-US")}
            </p>
            <p className="mt-1 text-[12px] text-muted">{guestPeople === 1 ? "Unique guest" : "Unique guests"}</p>
          </div>
        </div>

        {accountOpens + guestOpens > 0 && (
          <p className="mt-2 text-[12px] text-muted tabular-nums">
            {accountOpens.toLocaleString("en-US")} opens by accounts, {guestOpens.toLocaleString("en-US")} by guests
          </p>
        )}

        {report &&
          report.people === 0 &&
          report.opens === 0 &&
          (report.guestOpens ?? 0) === 0 &&
          !chosen &&
          status !== "loading" && (
            <p className="mt-3 text-[13px] text-muted">No opens recorded in this date range.</p>
          )}
      </div>

      {notice && (
        <div className="mt-3 text-[13px] text-danger" role="alert">
          <p>{notice}</p>
          {status === "error" && (
            <button
              type="button"
              onClick={() => void load(from, to)}
              className="mt-2 font-medium text-foreground underline decoration-line underline-offset-2"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {length > 1 && (report?.opens ?? 0) + (report?.guestOpens ?? 0) > 0 && (
        <>
          <div className="mt-5 flex gap-3">
            <div
              className="flex w-7 shrink-0 flex-col justify-between pb-px text-right text-[11px] text-muted tabular-nums"
              aria-hidden
            >
              <span>{peak.toLocaleString("en-US")}</span>
              <span>0</span>
            </div>
            <div
              ref={plot}
              role="group"
              tabIndex={0}
              aria-label={`Opens per day, ${countLabel(report?.opens ?? 0, "open", "opens")} from ${countLabel(report?.people ?? 0, "account", "accounts")}. Press or use arrow keys to inspect each day.`}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                at(event);
              }}
              onPointerMove={at}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setPicked(null);
              }}
              onKeyDown={onKey}
              onBlur={() => setPicked(null)}
              className={cn(
                "relative flex h-32 min-w-0 flex-1 touch-pan-y items-end rounded-lg border-b border-line outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                gap,
              )}
            >
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line/60" />
              {days.map((entry, position) => {
                const guest = entry.guestOpens ?? 0;
                const combined = entry.opens + guest;
                return (
                  <span
                    key={entry.day}
                    className={cn(
                      "relative flex h-full min-w-0 flex-1 flex-col justify-end transition-opacity duration-100",
                      index !== null && index !== position && "opacity-25",
                    )}
                  >
                    {combined === 0 ? (
                      <span className="h-[3%] w-full rounded-t-[3px] bg-foreground opacity-15" />
                    ) : (
                      <>
                        {guest > 0 && (
                          <span
                            className="w-full rounded-t-[3px] bg-accent"
                            style={{ height: `${(guest / peak) * 100}%`, minHeight: 2 }}
                          />
                        )}
                        {entry.opens > 0 && (
                          <span
                            className={cn("w-full bg-foreground", guest === 0 && "rounded-t-[3px]")}
                            style={{ height: `${(entry.opens / peak) * 100}%`, minHeight: 2 }}
                          />
                        )}
                      </>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex justify-between pl-10 text-[11px] text-muted" aria-hidden>
            {ticks.map((position, slot) => (
              <span key={slot}>
                {position === length - 1 && to === today ? "Today" : formatDay(days[position]?.day ?? "", now)}
              </span>
            ))}
          </div>
        </>
      )}
    </AdminSurface>
  );
}
