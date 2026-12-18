"use client";

import { cn } from "@/lib/cn";
import { TicketIcon } from "@heroicons-animated/react/ticket";
import { useBusinessCopy } from "./use-business-copy";

/**
 * Live preview of how a business coupon will look inside the Border Time rider app.
 * Styled to sit cleanly inside the Business dashboard without importing rider wallet state.
 */
export function CouponPreviewCard({
  businessName,
  city,
  offerValue,
  title,
  description,
  code,
  terms,
  expiresLabel,
  className,
}: {
  businessName: string;
  city: string;
  offerValue: string;
  title: string;
  description?: string;
  code: string;
  terms?: string;
  expiresLabel?: string | null;
  locale?: "en" | "es";
  className?: string;
}) {
  const { b } = useBusinessCopy();
  const preview = b.preview;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-line bg-background p-5 shadow-xs",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 92% 8%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 48%)",
        }}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-muted">
              {businessName} · {city}
            </p>
            <h3 className="mt-1 text-[18px] leading-snug font-bold tracking-[-0.025em] text-foreground">
              {title || preview.fallbackTitle}
            </h3>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-accent-ink">
            <TicketIcon size={14} className="flex shrink-0 items-center" aria-hidden />
            {offerValue || "15%"}
          </span>
        </div>

        {description ? (
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{description}</p>
        ) : null}

        <div className="my-4 border-t border-dashed border-line" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.08em] text-muted uppercase">
              {preview.showAtCounter}
            </p>
            <p className="mt-0.5 font-mono text-[16px] font-bold tracking-[0.08em] text-foreground">
              {code || preview.codeFallback}
            </p>
          </div>
          {expiresLabel ? (
            <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-muted tabular-nums">
              {preview.ends(expiresLabel)}
            </span>
          ) : (
            <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
              {preview.noExpiry}
            </span>
          )}
        </div>

        {terms ? <p className="mt-3 text-[11px] leading-relaxed text-muted">{terms}</p> : null}
      </div>
    </div>
  );
}
