"use client";

import { AdminSegmentedControl } from "@/components/admin/admin-controls";
import { AdminBadge, AdminEmpty, AdminSurface } from "@/components/admin/admin-primitives";
import type { Announcement, AnnouncementSurface } from "@/lib/announcement";
import {
  MAX_ANNOUNCEMENT_BODY,
  MAX_ANNOUNCEMENT_TITLE,
} from "@/lib/announcement";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { MegaphoneIcon } from "@heroicons-animated/react/megaphone";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState, type Dispatch, type SetStateAction } from "react";

const WHEN = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Chicago",
});

/** Critically damped, no overshoot: this arrives, it does not bounce. */
const ENTER = { type: "spring" as const, bounce: 0, duration: 0.36 };

type Problem = "empty" | "no-devices" | "failed";

/**
 * Sends one push notification to every subscribed device and sets the active in-app notice
 * (banner or modal), or schedules it for later via the 15-minute cron.
 */
export function AnnouncementComposer({
  history,
  setHistory,
  deviceCount,
}: {
  history: Announcement[];
  setHistory: Dispatch<SetStateAction<Announcement[]>>;
  deviceCount?: number;
}) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const bodyId = useId();
  const urlId = useId();
  const historyId = useId();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/");
  const [surface, setSurface] = useState<AnnouncementSurface>("modal");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [justSentId, setJustSentId] = useState<string | null>(null);
  const [toggleProblem, setToggleProblem] = useState(false);
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const whenId = useId();

  useEffect(() => {
    if (!later) return;
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [later]);

  const titleLeft = MAX_ANNOUNCEMENT_TITLE - title.length;
  const bodyLeft = MAX_ANNOUNCEMENT_BODY - body.length;
  const whenIso = later && when ? new Date(when) : null;
  const whenValid =
    !later || (whenIso !== null && whenIso.getTime() >= now + 60_000);
  const ready =
    title.trim().length > 0 && body.trim().length > 0 && whenValid && !sending;

  const send = async () => {
    const timeOk =
      !later || (whenIso !== null && whenIso.getTime() >= Date.now() + 60_000);
    if (!timeOk) setNow(Date.now());
    const filled = title.trim().length > 0 && body.trim().length > 0;
    if (!filled || !timeOk || sending) {
      haptic("error");
      if (!filled) setProblem("empty");
      return;
    }
    haptic("selection");
    setSending(true);
    setProblem(null);
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          url: url.trim() || "/",
          surface,
          scheduledFor: later && whenIso ? whenIso.toISOString() : undefined,
        }),
      });
      if (!response.ok) {
        haptic("error");
        setProblem(response.status === 409 ? "no-devices" : "failed");
        return;
      }
      const data = (await response.json()) as { announcement: Announcement };
      haptic("success");
      setHistory((current) =>
        data.announcement.status === "scheduled"
          ? [data.announcement, ...current]
          : [
              data.announcement,
              ...current.map((entry) => ({ ...entry, active: false })),
            ],
      );
      setLater(false);
      setWhen("");
      setJustSentId(data.announcement.id);
      setTitle("");
      setBody("");
      setUrl("/");
      setSurface("modal");
    } catch {
      haptic("error");
      setProblem("failed");
    } finally {
      setSending(false);
    }
  };

  const cancel = async (id: string) => {
    haptic("selection");
    setToggleProblem(false);
    const before = history;
    setHistory((current) => current.filter((entry) => entry.id !== id));
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new Error("rejected");
    } catch {
      haptic("error");
      setHistory(before);
      setToggleProblem(true);
    }
  };

  /** Optimistic: the switch moves immediately and reverts if the server rejects it. */
  const setActive = async (id: string, active: boolean) => {
    haptic("selection");
    setToggleProblem(false);
    const before = history;
    setHistory((current) =>
      current.map((entry) => ({
        ...entry,
        active: entry.id === id ? active : active ? false : entry.active,
      })),
    );
    try {
      const response = await fetch("/api/admin/announcements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, active }),
      });
      if (!response.ok) throw new Error("rejected");
    } catch {
      haptic("error");
      setHistory(before);
      setToggleProblem(true);
    }
  };

  const message =
    problem === "empty"
      ? "Title and body cannot be empty."
      : problem === "no-devices"
        ? "No device has notifications enabled yet."
        : problem === "failed"
          ? "That broadcast did not go out. Try again."
          : null;

  const previewTitle = title.trim() || "New: live camera at Veterans";
  const previewBody = body.trim() || "Watch Brownsville's bridges live, right from the crossing card.";
  const previewBullets = previewBody.includes("•")
    ? previewBody
        .split("•")
        .map((chunk) => chunk.trim())
        .filter(Boolean)
    : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        <AdminSurface className="p-5">
          <div className="space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={titleId} className="text-[12px] font-medium text-muted">
                  Title
                </label>
                <span className="text-[12px] text-muted tabular-nums">{titleLeft} left</span>
              </div>
              <input
                id={titleId}
                type="text"
                enterKeyHint="next"
                autoComplete="off"
                maxLength={MAX_ANNOUNCEMENT_TITLE}
                value={title}
                onChange={(event) => {
                  setProblem(null);
                  setTitle(event.target.value);
                }}
                placeholder="New: live camera at Veterans"
                className="mt-1.5 block h-11 w-full appearance-none rounded-2xl border border-line bg-background px-4 text-[15px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={bodyId} className="text-[12px] font-medium text-muted">
                  Message body
                </label>
                <span className="text-[12px] text-muted tabular-nums">{bodyLeft} left</span>
              </div>
              <textarea
                id={bodyId}
                rows={3}
                maxLength={MAX_ANNOUNCEMENT_BODY}
                value={body}
                onChange={(event) => {
                  setProblem(null);
                  setBody(event.target.value);
                }}
                placeholder="Watch Brownsville's bridges live, right from the card."
                className="mt-1.5 block w-full resize-none appearance-none rounded-2xl border border-line bg-background px-4 py-3 text-[15px] leading-snug text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
              />
              <p className="mt-1.5 text-[12px] text-muted">
                Tip: Separate items with &bull; to display a bullet list inside a modal notice.
              </p>
            </div>

            <div>
              <p className="text-[12px] font-medium text-muted">In-app surface</p>
              <div className="mt-2">
                <AdminSegmentedControl
                  label="In-app surface"
                  size="md"
                  value={surface}
                  onChange={(next) => {
                    setProblem(null);
                    setSurface(next);
                  }}
                  options={[
                    { id: "modal", label: "Modal sheet" },
                    { id: "banner", label: "Header banner" },
                  ]}
                />
              </div>
              <p className="mt-2 text-[12px] leading-snug text-muted">
                {surface === "banner"
                  ? "Sits under the bridges header until dismissed."
                  : "Opens as a focused sheet when riders next open the app."}
              </p>
            </div>

            <div>
              <label htmlFor={urlId} className="block text-[12px] font-medium text-muted">
                Destination path
              </label>
              <input
                id={urlId}
                type="text"
                enterKeyHint="send"
                autoComplete="off"
                value={url}
                onChange={(event) => {
                  setProblem(null);
                  setUrl(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void send();
                }}
                placeholder="/"
                className="mt-1.5 block h-11 w-full appearance-none rounded-2xl border border-line bg-background px-4 font-mono text-[13px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
              />
              <p className="mt-1.5 text-[12px] leading-snug text-muted">
                Same-origin path such as <code>/</code>, <code>/exchange</code>, or <code>/?lang=es</code>.
              </p>
            </div>

            <div className="border-t border-line pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label htmlFor={whenId} className="text-[13px] font-medium text-foreground">
                    Schedule for later
                  </label>
                  <p className="text-[12px] text-muted">
                    Checked every 15 min (paused 10 PM - 4 AM CT quiet hours).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={later}
                  aria-label="Schedule for later"
                  onClick={() => {
                    haptic("selection");
                    setProblem(null);
                    setNow(Date.now());
                    setLater((value) => !value);
                  }}
                  className="group -my-2 -mr-1 grid size-11 shrink-0 place-items-center"
                >
                  <span
                    className={cn(
                      "relative h-[26px] w-[44px] rounded-full transition-colors duration-200",
                      later ? "bg-accent" : "bg-surface-strong",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out group-active:scale-90",
                        later && "translate-x-[18px]",
                      )}
                    />
                  </span>
                </button>
              </div>
              {later && (
                <input
                  id={whenId}
                  type="datetime-local"
                  value={when}
                  onChange={(event) => {
                    setProblem(null);
                    setNow(Date.now());
                    setWhen(event.target.value);
                  }}
                  className="mt-3 block h-11 w-full appearance-none rounded-2xl border border-line bg-background px-4 text-[15px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              )}
            </div>

            {message && (
              <p role="alert" className="text-[13px] leading-snug text-danger">
                {message}
              </p>
            )}

            <button
              type="button"
              disabled={!ready}
              aria-busy={sending}
              onClick={() => void send()}
              className={cn(
                "h-12 w-full rounded-full bg-accent text-[15px] font-semibold text-accent-ink transition-transform duration-100 ease-out active:scale-[0.98] disabled:opacity-50",
                sending && !reduce && "animate-pulse",
              )}
            >
              {sending
                ? later
                  ? "Scheduling..."
                  : "Sending..."
                : later
                  ? "Schedule broadcast"
                  : deviceCount !== undefined
                    ? `Send to ${deviceCount.toLocaleString("en-US")} ${deviceCount === 1 ? "device" : "devices"}`
                    : "Send broadcast"}
            </button>
          </div>
        </AdminSurface>

        {/* Live In-App Surface Preview */}
        <AdminSurface className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-muted">Live preview</p>
            <AdminBadge tone="accent">{surface === "banner" ? "Banner" : "Modal"}</AdminBadge>
          </div>

          {surface === "banner" ? (
            <div className="mt-3 rounded-2xl border border-line bg-background px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-foreground">{previewTitle}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted">{previewBody}</p>
                </div>
                <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[12px] font-semibold text-accent-ink">
                  View
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-3 rounded-2xl border border-line bg-background p-4">
              <p className="text-[16px] font-bold tracking-[-0.02em] text-foreground">{previewTitle}</p>
              {previewBullets ? (
                <ul className="mt-2 space-y-1 text-[13px] leading-snug text-muted">
                  {previewBullets.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-accent" aria-hidden>&bull;</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{previewBody}</p>
              )}
              <div className="mt-3.5 flex items-center justify-end gap-2">
                <span className="rounded-full border border-line px-3 py-1 text-[12px] font-medium text-muted">
                  Dismiss
                </span>
                <span className="rounded-full bg-foreground px-3.5 py-1 text-[12px] font-semibold text-background">
                  Open {url.trim() || "/"}
                </span>
              </div>
            </div>
          )}
        </AdminSurface>
      </div>

      {/* Broadcast History */}
      <section className="min-w-0" aria-labelledby={historyId}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 id={historyId} className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">
            Broadcast history
          </h3>
          <AdminBadge>{history.length} total</AdminBadge>
        </div>
        <p className="mt-1 text-[13px] leading-snug text-muted">
          Only one notice can be live inside the app at a time. Flipping a past broadcast on replaces the current in-app notice without re-sending push notifications.
        </p>

        {toggleProblem && (
          <p role="alert" className="mt-2.5 text-[13px] text-danger">
            That change did not save. Try again.
          </p>
        )}

        {history.length === 0 ? (
          <AdminEmpty
            className="mt-3.5"
            icon={<MegaphoneIcon size={20} className="flex items-center" aria-hidden />}
            title="No broadcasts sent yet"
            detail="Sent and scheduled announcements will appear here."
          />
        ) : (
          <AdminSurface className="mt-3.5">
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {history.map((entry) => (
                  <motion.li
                    key={entry.id}
                    layout={!reduce}
                    initial={entry.id === justSentId && !reduce ? { opacity: 0, y: -8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reduce ? { duration: 0.12 } : ENTER}
                    className="flex items-start gap-4 px-4 py-3.5"
                  >
                    <div
                      className={cn(
                        "min-w-0 flex-1",
                        !entry.active && entry.status === "sent" && "opacity-60",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-[14px] font-medium text-foreground">{entry.title}</p>
                        {entry.status === "sent" && entry.active && (
                          <AdminBadge tone="accent">Live</AdminBadge>
                        )}
                        {entry.status === "scheduled" && <AdminBadge>Scheduled</AdminBadge>}
                        {entry.status === "failed" && <AdminBadge tone="danger">Failed</AdminBadge>}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{entry.body}</p>
                      <p className="mt-1.5 text-[12px] text-muted tabular-nums">
                        {entry.status === "sent" ? (
                          <>
                            {entry.surface === "banner" ? "Banner" : "Modal"},{" "}
                            {WHEN.format(new Date(entry.sentAt))},{" "}
                            {entry.recipients.toLocaleString("en-US")}{" "}
                            {entry.recipients === 1 ? "device" : "devices"}
                          </>
                        ) : (
                          <>
                            {entry.status === "failed" ? "No devices reached, " : "Queued for "}
                            {entry.scheduledFor ? WHEN.format(new Date(entry.scheduledFor)) : ""} CT
                          </>
                        )}
                      </p>
                    </div>

                    {entry.status !== "sent" ? (
                      <button
                        type="button"
                        onClick={() => void cancel(entry.id)}
                        aria-label={`Cancel "${entry.title}"`}
                        className="-my-1 -mr-1 inline-flex h-10 shrink-0 items-center rounded-full px-3 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10"
                      >
                        Cancel
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={entry.active}
                        aria-label={`Show "${entry.title}" in the app`}
                        onClick={() => void setActive(entry.id, !entry.active)}
                        className="group -my-1 -mr-1 grid size-11 shrink-0 place-items-center"
                      >
                        <span
                          className={cn(
                            "relative h-[26px] w-[44px] rounded-full transition-colors duration-200",
                            entry.active ? "bg-accent" : "bg-surface-strong",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out group-active:scale-90",
                              entry.active && "translate-x-[18px]",
                            )}
                          />
                        </span>
                      </button>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </AdminSurface>
        )}
      </section>
    </div>
  );
}
