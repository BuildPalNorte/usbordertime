import { cn } from "@/lib/cn";
import type { CSSProperties, ReactNode } from "react";

/**
 * Reusable server-safe layout and data-display primitives for `/admin`.
 * Every surface uses the app's semantic CSS custom properties so light and dark modes stay locked.
 */

export function AdminSection({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-[17px] leading-snug font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
          {hint && <p className="mt-1 max-w-[65ch] text-[13px] leading-relaxed text-muted">{hint}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

export function AdminSurface({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-3xl border border-line bg-surface", className)}>
      {children}
    </div>
  );
}

export type AdminStatItem = {
  label: string;
  value: string | number;
  detail: string;
  emphasis?: "default" | "accent" | "danger";
  onClick?: () => void;
};

/** Hairline-divided grouped stat strip: keeps visual weight on the numbers rather than card chrome. */
export function AdminStatStrip({
  items,
  columns = 4,
  className,
  style,
}: {
  items: readonly AdminStatItem[];
  columns?: 2 | 3 | 4 | 5;
  className?: string;
  style?: CSSProperties;
}) {
  const gridCols =
    columns === 5
      ? "grid-cols-2 max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 lg:grid-cols-5"
      : columns === 4
        ? "grid-cols-2 lg:grid-cols-4"
        : columns === 3
          ? "grid-cols-1 sm:grid-cols-3"
          : "grid-cols-2";

  return (
    <dl
      className={cn(
        "grid gap-px overflow-hidden rounded-3xl border border-line bg-line",
        gridCols,
        className,
      )}
      style={style}
    >
      {items.map((item) => {
        const body = (
          <>
            <dt className="flex items-center justify-between gap-2 text-[12px] font-medium text-muted">
              <span className="truncate">{item.label}</span>
              {item.onClick && (
                <span
                  aria-hidden
                  className="text-[11px] text-muted/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                >
                  &rsaquo;
                </span>
              )}
            </dt>
            <dd
              className={cn(
                "mt-2 text-[28px] leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-[32px]",
                item.emphasis === "accent"
                  ? "text-accent"
                  : item.emphasis === "danger"
                    ? "text-danger"
                    : "text-foreground",
              )}
            >
              {typeof item.value === "number" ? item.value.toLocaleString("en-US") : item.value}
            </dd>
            <p className="mt-2 text-[12px] leading-snug text-muted tabular-nums">{item.detail}</p>
          </>
        );

        if (item.onClick) {
          return (
            <div key={item.label} className="bg-surface">
              <button
                type="button"
                onClick={item.onClick}
                className="group block h-full w-full px-4 py-4 text-left transition-colors hover:bg-surface-strong/35 active:bg-surface-strong/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                {body}
              </button>
            </div>
          );
        }

        return (
          <div key={item.label} className="bg-surface px-4 py-4">
            {body}
          </div>
        );
      })}
    </dl>
  );
}

export function AdminMeterBar({
  share,
  tone = "foreground",
  className,
}: {
  /** Fraction between 0 and 1. */
  share: number;
  tone?: "foreground" | "accent" | "danger";
  className?: string;
}) {
  const pct = share <= 0 ? 0 : Math.min(100, Math.max(2, Math.round(share * 100)));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-strong", className)} aria-hidden>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
          tone === "accent" ? "bg-accent" : tone === "danger" ? "bg-danger" : "bg-foreground",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export type SplitSegment = {
  label: string;
  value: number;
  detail?: string;
  tone: "foreground" | "accent";
};

/** Two-part proportional split bar with aligned legend. Locked to foreground + single accent. */
export function AdminSplitBar({
  segments,
  className,
}: {
  segments: readonly [SplitSegment, SplitSegment];
  className?: string;
}) {
  const total = segments[0].value + segments[1].value;
  const firstPct = total > 0 ? Math.round((segments[0].value / total) * 100) : 0;
  const secondPct = total > 0 ? 100 - firstPct : 0;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong" aria-hidden>
        {segments[0].value > 0 && (
          <div
            className={cn(
              "h-full rounded-l-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
              segments[1].value === 0 && "rounded-r-full",
              segments[0].tone === "accent" ? "bg-accent" : "bg-foreground",
            )}
            style={{ width: `${firstPct}%` }}
          />
        )}
        {segments[1].value > 0 && (
          <div
            className={cn(
              "h-full rounded-r-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
              segments[0].value === 0 && "rounded-l-full",
              segments[1].tone === "accent" ? "bg-accent" : "bg-foreground",
            )}
            style={{ width: `${secondPct}%` }}
          />
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 text-[12px]">
        {segments.map((segment, index) => {
          const pct = index === 0 ? firstPct : secondPct;
          return (
            <div key={segment.label} className="inline-flex items-baseline gap-1.5 tabular-nums">
              <span
                aria-hidden
                className={cn(
                  "inline-block size-2 shrink-0 translate-y-[-1px] rounded-full",
                  segment.tone === "accent" ? "bg-accent" : "bg-foreground",
                )}
              />
              <span className="font-medium text-foreground">{segment.label}</span>
              <span className="text-muted">
                {segment.value.toLocaleString("en-US")} ({pct}%)
              </span>
              {segment.detail && <span className="text-muted">{segment.detail}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminBadge({
  tone = "default",
  className,
  children,
}: {
  tone?: "default" | "accent" | "danger";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap tabular-nums",
        tone === "accent" && "bg-accent/12 text-accent",
        tone === "danger" && "bg-danger/12 text-danger",
        tone === "default" && "border border-line bg-background text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function AdminEmpty({
  icon,
  title,
  detail,
  className,
}: {
  icon?: ReactNode;
  title: string;
  detail?: string;
  className?: string;
}) {
  return (
    <AdminSurface className={cn("px-5 py-8 text-center", className)}>
      {icon && (
        <div className="mx-auto mb-2.5 flex size-10 items-center justify-center rounded-2xl bg-surface-strong text-muted">
          {icon}
        </div>
      )}
      <p className="text-[14px] font-medium text-foreground">{title}</p>
      {detail && <p className="mx-auto mt-1 max-w-[38ch] text-[13px] text-muted">{detail}</p>}
    </AdminSurface>
  );
}
