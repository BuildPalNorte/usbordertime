"use client";

import {
  AdminBadge,
  AdminEmpty,
  AdminSection,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { businessAgo, businessMoment } from "@/lib/business-copy";
import {
  effectiveCouponState,
  normalizeCouponCode,
  type BusinessCoupon,
  type BusinessPartner,
  type CouponRedemption,
  type ValidationOutcome,
} from "@/lib/business";
import { businessStaffPath } from "@/lib/business-routes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowPathIcon } from "@heroicons-animated/react/arrow-path";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { ClipboardDocumentIcon } from "@heroicons-animated/react/clipboard-document";
import { QrCodeIcon } from "@heroicons-animated/react/qr-code";
import { XCircleIcon } from "@heroicons-animated/react/x-circle";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useBusinessPortal } from "./business-shell";
import { useBusinessCopy } from "./use-business-copy";

type CheckResult = {
  outcome: ValidationOutcome;
  coupon: BusinessCoupon | null;
  redeemedJustNow?: boolean;
};

export function ValidatePanel() {
  const { business, setBusiness, coupons, setCoupons, redemptions, setRedemptions, subdomain, now } =
    useBusinessPortal();
  const { locale, b, fail } = useBusinessCopy();
  const v = b.validate;
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"check" | "redeem" | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rotatingPin, setRotatingPin] = useState(false);
  const [copied, setCopied] = useState<"pin" | "link" | null>(null);

  const activeCoupons = useMemo(
    () => coupons.filter((coupon) => effectiveCouponState(coupon, now) === "active"),
    [coupons, now],
  );

  const staffPath = `${businessStaffPath(subdomain)}?b=${encodeURIComponent(business.slug)}`;
  const staffFullUrl =
    typeof window !== "undefined" ? `${window.location.origin}${staffPath}` : staffPath;

  const runValidation = async (mode: "check" | "redeem", overrideCode?: string) => {
    const targetCode = normalizeCouponCode(overrideCode ?? code);
    if (!targetCode) {
      setError(v.enterCode);
      return;
    }
    setBusy(mode);
    setError(null);
    haptic("selection");

    try {
      const response = await fetch("/api/business/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: targetCode, mode, note }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            outcome?: ValidationOutcome;
            coupon?: BusinessCoupon | null;
            redemption?: CouponRedemption;
            error?: string;
            code?: string;
          }
        | null;

      if (!response.ok || !payload?.outcome) {
        setError(fail(payload?.code));
        haptic("error");
        setBusy(null);
        return;
      }

      setResult({
        outcome: payload.outcome,
        coupon: payload.coupon ?? null,
        redeemedJustNow: mode === "redeem" && Boolean(payload.redemption),
      });

      if (payload.coupon) {
        setCoupons((current) =>
          current.map((item) => (item.id === payload.coupon!.id ? payload.coupon! : item)),
        );
      }
      if (payload.redemption) {
        setRedemptions((current) => [payload.redemption!, ...current]);
        setNote("");
        haptic("success");
      } else if (!payload.outcome.ok) {
        haptic("error");
      }
    } catch {
      setError(fail("network"));
      haptic("error");
    } finally {
      setBusy(null);
    }
  };

  const handleCheckSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runValidation("check");
  };

  const rotatePin = async () => {
    if (rotatingPin) return;
    setRotatingPin(true);
    haptic("medium");
    try {
      const response = await fetch("/api/business/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotateStaffPin: true }),
      });
      const payload = (await response.json().catch(() => null)) as { business?: BusinessPartner } | null;
      if (response.ok && payload?.business) {
        setBusiness(payload.business);
        haptic("success");
      } else {
        haptic("error");
      }
    } catch {
      haptic("error");
    } finally {
      setRotatingPin(false);
    }
  };

  const copyText = async (value: string, kind: "pin" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
      haptic("success");
      setCopied(kind);
      window.setTimeout(() => setCopied((cur) => (cur === kind ? null : cur)), 1800);
    } catch {
      haptic("error");
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Counter Validator */}
        <AdminSection
          title={v.title}
          hint={v.hint}
        >
          <AdminSurface className="p-5 sm:p-6">
            <form onSubmit={handleCheckSubmit} className="space-y-4">
              <div>
                <label htmlFor="val-code" className="block text-[12px] font-medium text-muted">
                  {v.code}
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="val-code"
                    autoComplete="off"
                    value={code}
                    onChange={(event) => {
                      setCode(normalizeCouponCode(event.target.value));
                      setResult(null);
                    }}
                    placeholder={v.placeholder}
                    className="h-12 w-full min-w-0 rounded-2xl border border-line bg-background px-4 font-mono text-[18px] font-bold tracking-[0.1em] text-foreground uppercase outline-none placeholder:font-sans placeholder:text-[14px] placeholder:font-normal placeholder:tracking-normal placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className="inline-flex h-12 shrink-0 items-center rounded-2xl bg-foreground px-5 text-[14px] font-semibold text-background transition-transform duration-100 active:scale-[0.97] disabled:opacity-60"
                  >
                    {busy === "check" ? v.checking : v.check}
                  </button>
                </div>
              </div>

              {activeCoupons.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium text-muted">{v.quickTest}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeCoupons.slice(0, 6).map((coupon) => (
                      <button
                        key={coupon.id}
                        type="button"
                        onClick={() => {
                          setCode(coupon.code);
                          void runValidation("check", coupon.code);
                        }}
                        className="rounded-full border border-line bg-background px-3 py-1 font-mono text-[12px] font-semibold text-foreground transition-colors hover:border-accent/50 hover:bg-accent/6"
                      >
                        {coupon.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="val-note" className="block text-[12px] font-medium text-muted">
                  {v.note}
                </label>
                <input
                  id="val-note"
                  maxLength={140}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={v.notePlaceholder}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[13px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>
            </form>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-2xl border border-danger/25 bg-danger/8 px-3.5 py-2.5 text-[13px] font-medium text-danger"
              >
                {error}
              </p>
            )}

            {/* Result Card */}
            {result && (
              <div
                className={cn(
                  "mt-5 rounded-3xl border p-4 sm:p-5",
                  result.outcome.ok
                    ? "border-accent/30 bg-accent/8"
                    : "border-danger/30 bg-danger/8",
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl",
                      result.outcome.ok ? "bg-accent/18 text-accent" : "bg-danger/15 text-danger",
                    )}
                  >
                    {result.outcome.ok ? (
                      <CheckCircleIcon size={20} className="flex items-center" aria-hidden />
                    ) : (
                      <XCircleIcon size={20} className="flex items-center" aria-hidden />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-foreground">
                        {result.redeemedJustNow
                          ? v.redeemedTitle
                          : result.outcome.ok
                            ? v.validTitle
                            : v.invalidTitle}
                      </p>
                      {result.coupon && <AdminBadge tone={result.outcome.ok ? "accent" : "danger"}>{result.coupon.offerValue}</AdminBadge>}
                    </div>
                    <p className="mt-1 text-[13px] text-muted">
                      {result.outcome.ok
                        ? result.outcome.remaining === null
                          ? v.validReady
                          : v.validLeft(result.outcome.remaining)
                        : v.reasons[result.outcome.reason]}
                    </p>

                    {result.coupon && (
                      <div className="mt-3 rounded-2xl border border-line bg-background/90 px-3.5 py-2.5">
                        <p className="text-[14px] font-semibold text-foreground">{result.coupon.title}</p>
                        {result.coupon.terms && (
                          <p className="mt-0.5 text-[12px] text-muted">{result.coupon.terms}</p>
                        )}
                        <p className="mt-1.5 text-[11px] text-muted tabular-nums">
                          {v.total(result.coupon.redemptionsCount, result.coupon.maxRedemptions)}
                        </p>
                      </div>
                    )}

                    {result.outcome.ok && !result.redeemedJustNow && (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busy === "redeem"}
                          onClick={() => void runValidation("redeem")}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-5 text-[13px] font-semibold text-accent-ink transition-transform duration-100 active:scale-[0.97] disabled:opacity-60"
                        >
                          <CheckCircleIcon size={16} className="flex items-center" aria-hidden />
                          <span>{busy === "redeem" ? v.confirming : v.confirm}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </AdminSurface>
        </AdminSection>

        {/* Staff Counter Access */}
        <AdminSection
          title={v.staffTitle}
          hint={v.staffHint}
        >
          <AdminSurface className="p-5 sm:p-6">
            <div className="space-y-3">
              <div className="rounded-2xl border border-line bg-background px-4 py-3">
                <p className="text-[11px] font-medium text-muted">{v.businessCode}</p>
                <p className="mt-1 font-mono text-[15px] font-semibold text-foreground">{business.slug}</p>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-background px-4 py-3">
                <div>
                  <p className="text-[11px] font-medium text-muted">{v.storePin}</p>
                  <p className="mt-1 font-mono text-[18px] font-bold tracking-[0.16em] text-foreground">
                    {business.staffPin}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={rotatingPin}
                  onClick={() => void rotatePin()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-muted hover:text-foreground disabled:opacity-50"
                >
                  <ArrowPathIcon size={14} className="flex items-center" aria-hidden />
                  <span>{rotatingPin ? v.rotating : v.newPin}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyText(business.staffPin, "pin")}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-background px-3.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/50"
              >
                <ClipboardDocumentIcon size={14} className="flex items-center text-muted" aria-hidden />
                <span>{copied === "pin" ? v.pinCopied : v.copyPin}</span>
              </button>
              <button
                type="button"
                onClick={() => void copyText(staffFullUrl, "link")}
                className="inline-flex h-9 items-center rounded-full border border-line bg-background px-3.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/50"
              >
                {copied === "link" ? v.linkCopied : v.copyLink}
              </button>
              <Link
                href={staffPath}
                className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-[12px] font-semibold text-background"
              >
                {v.openCounter}
              </Link>
            </div>

            <p className="mt-4 text-[12px] leading-relaxed text-muted">{v.staffBody}</p>
          </AdminSurface>
        </AdminSection>
      </div>

      {/* Validation History */}
      <AdminSection
        title={v.logTitle}
        hint={v.logHint}
      >
        {redemptions.length === 0 ? (
          <AdminEmpty
            icon={<QrCodeIcon size={20} className="flex items-center" aria-hidden />}
            title={v.logEmptyTitle}
            detail={v.logEmptyDetail}
          />
        ) : (
          <AdminSurface>
            <ul className="divide-y divide-line">
              {redemptions.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[13px] font-bold text-foreground">{entry.couponCode}</span>
                      <span className="truncate text-[13px] text-foreground">{entry.couponTitle}</span>
                    </div>
                    {entry.note && <p className="mt-0.5 text-[12px] text-muted">{entry.note}</p>}
                  </div>
                  <div className="flex items-center gap-2.5 text-[12px] text-muted">
                    <AdminBadge>{entry.validatedBy === "staff_pin" ? v.staffBadge : v.ownerBadge}</AdminBadge>
                    <span title={businessMoment(entry.redeemedAt, locale)} className="tabular-nums">
                      {businessAgo(entry.redeemedAt, now, b)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </AdminSurface>
        )}
      </AdminSection>
    </div>
  );
}
