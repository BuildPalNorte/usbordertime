"use client";

import {
  AdminBadge,
  AdminEmpty,
  AdminSection,
  AdminStatStrip,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { businessAgo, businessDay } from "@/lib/business-copy";
import {
  businessChecklist,
  businessStatusMeta,
  effectiveCouponState,
} from "@/lib/business";
import { businessStaffPath } from "@/lib/business-routes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { ClipboardDocumentIcon } from "@heroicons-animated/react/clipboard-document";
import { QrCodeIcon } from "@heroicons-animated/react/qr-code";
import { TicketIcon } from "@heroicons-animated/react/ticket";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useBusinessPortal } from "./business-shell";
import { CouponPreviewCard } from "./coupon-preview-card";
import { useBusinessCopy } from "./use-business-copy";

export function OverviewPanel() {
  const { business, coupons, redemptions, subdomain, now, openTab, openCreateCoupon } = useBusinessPortal();
  const { locale, b } = useBusinessCopy();
  const o = b.overview;
  const [copied, setCopied] = useState<"pin" | "link" | null>(null);

  const status = b.status[business.status];
  const statusTone = businessStatusMeta(business.status).tone;
  const activeCoupons = useMemo(
    () => coupons.filter((coupon) => effectiveCouponState(coupon, now) === "active"),
    [coupons, now],
  );
  const draftOrPaused = coupons.length - activeCoupons.length;
  const totalRedemptions = useMemo(
    () => coupons.reduce((sum, coupon) => sum + coupon.redemptionsCount, 0),
    [coupons],
  );
  const checklist = useMemo(
    () => businessChecklist(business, coupons, totalRedemptions),
    [business, coupons, totalRedemptions],
  );
  const completedSteps = checklist.filter((step) => step.done).length;
  const featuredCoupon = activeCoupons[0] ?? coupons[0] ?? null;
  const featuredTitle =
    featuredCoupon && locale === "es" && featuredCoupon.titleEs ? featuredCoupon.titleEs : featuredCoupon?.title;

  const stepText = (id: string): { label: string; detail: string } => {
    if (id === "profile") {
      return { label: o.steps.profile, detail: o.profileDetail(business.name, business.city) };
    }
    if (id === "coupon") {
      return {
        label: o.steps.coupon,
        detail:
          activeCoupons.length > 0
            ? o.couponReady(coupons.length)
            : coupons.length > 0
              ? o.couponDraft
              : o.couponEmpty,
      };
    }
    if (id === "validate") {
      return {
        label: o.steps.validate,
        detail: totalRedemptions > 0 ? o.validated(totalRedemptions) : o.validateEmpty,
      };
    }
    return {
      label: o.steps.launch,
      detail:
        business.status === "live" ? o.launchLive : business.status === "approved" ? o.launchApproved : o.launchWaiting,
    };
  };

  const staffUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${businessStaffPath(subdomain)}?b=${encodeURIComponent(business.slug)}`
      : `${businessStaffPath(subdomain)}?b=${encodeURIComponent(business.slug)}`;

  const copyText = async (value: string, kind: "pin" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
      haptic("success");
      setCopied(kind);
      window.setTimeout(() => setCopied((cur) => (cur === kind ? null : cur)), 2000);
    } catch {
      haptic("error");
    }
  };

  return (
    <div className="space-y-8">
      {/* Rollout & Waitlist Banner */}
      <AdminSurface className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-[66ch]">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge tone={statusTone}>{status.label}</AdminBadge>
              {business.foundingPartner && <AdminBadge>{o.priority}</AdminBadge>}
            </div>
            <h2 className="mt-3 text-[19px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
              {business.status === "live" ? o.liveTitle(business.name) : o.welcome(business.name)}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{status.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {coupons.length === 0 ? (
              <button
                type="button"
                onClick={openCreateCoupon}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-semibold text-background transition-transform duration-100 active:scale-[0.97]"
              >
                {o.firstCoupon}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openTab("validate")}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-semibold text-background transition-transform duration-100 active:scale-[0.97]"
              >
                <QrCodeIcon size={15} className="flex items-center" aria-hidden />
                {o.testValidation}
              </button>
            )}
          </div>
        </div>
      </AdminSurface>

      {/* Core Metrics */}
      <AdminStatStrip
        columns={4}
        items={[
          {
            label: o.activeCoupons,
            value: activeCoupons.length,
            detail: activeCoupons.length > 0 ? o.activeDetail : o.activateHint,
            emphasis: activeCoupons.length > 0 ? "accent" : "default",
            onClick: () => openTab("coupons"),
          },
          {
            label: o.redemptions,
            value: totalRedemptions,
            detail: redemptions[0] ? o.lastValidated(businessAgo(redemptions[0].redeemedAt, now, b)) : o.noneYet,
            onClick: () => openTab("validate"),
          },
          {
            label: o.draftPaused,
            value: draftOrPaused,
            detail: o.offersCreated(coupons.length),
            onClick: () => openTab("coupons"),
          },
          {
            label: o.readiness,
            value: `${completedSteps}/${checklist.length}`,
            detail: business.corridor || business.city,
          },
        ]}
      />

      {/* Checklist + Preview Grid */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Readiness Checklist */}
        <AdminSection
          title={o.checklistTitle}
          hint={o.checklistHint}
        >
          <AdminSurface>
            <ul className="divide-y divide-line">
              {checklist.map((step) => {
                const text = stepText(step.id);
                return (
                <li key={step.id} className="flex items-start justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                        step.done ? "bg-accent/14 text-accent" : "border border-line bg-background text-muted",
                      )}
                    >
                      {step.done ? (
                        <CheckCircleIcon size={16} className="flex items-center" aria-hidden />
                      ) : (
                        <span className="size-1.5 rounded-full bg-muted/60" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className={cn("text-[14px] font-medium", step.done ? "text-foreground" : "text-foreground")}>
                        {text.label}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">{text.detail}</p>
                    </div>
                  </div>
                  {!step.done && step.id === "coupon" && (
                    <button
                      type="button"
                      onClick={openCreateCoupon}
                      className="shrink-0 rounded-full border border-line bg-background px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/50"
                    >
                      {o.create}
                    </button>
                  )}
                  {!step.done && step.id === "validate" && (
                    <button
                      type="button"
                      onClick={() => openTab("validate")}
                      className="shrink-0 rounded-full border border-line bg-background px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/50"
                    >
                      {o.test}
                    </button>
                  )}
                </li>
                );
              })}
            </ul>
          </AdminSurface>
        </AdminSection>

        {/* Live Preview + Staff Counter Quick Card */}
        <div className="space-y-6">
          <AdminSection
            title={o.previewTitle}
            hint={o.previewHint}
            action={
              <button
                type="button"
                onClick={() => (featuredCoupon ? openTab("coupons") : openCreateCoupon())}
                className="text-[12px] font-semibold text-accent hover:underline"
              >
                {featuredCoupon ? o.manage : o.createOne}
              </button>
            }
          >
            {featuredCoupon ? (
              <CouponPreviewCard
                businessName={business.name}
                city={business.city}
                offerValue={featuredCoupon.offerValue}
                title={featuredTitle ?? ""}
                description={featuredCoupon.description}
                code={featuredCoupon.code}
                terms={featuredCoupon.terms}
                expiresLabel={featuredCoupon.expiresAt ? businessDay(featuredCoupon.expiresAt, locale) : null}
              />
            ) : (
              <AdminEmpty
                icon={<TicketIcon size={20} className="flex items-center" aria-hidden />}
                title={o.previewEmptyTitle}
                detail={o.previewEmptyDetail}
              />
            )}
          </AdminSection>

          <AdminSection
            title={o.staffTitle}
            hint={o.staffHint}
          >
            <AdminSurface className="p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-background px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-muted">{o.businessCode}</p>
                  <p className="mt-1 truncate font-mono text-[14px] font-semibold text-foreground">{business.slug}</p>
                </div>
                <div className="rounded-2xl border border-line bg-background px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-muted">{o.storePin}</p>
                  <p className="mt-1 font-mono text-[14px] font-semibold tracking-[0.12em] text-foreground">
                    {business.staffPin}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(business.staffPin, "pin")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-background px-3.5 text-[12px] font-medium text-foreground hover:bg-surface-strong/50"
                >
                  <ClipboardDocumentIcon size={14} className="flex items-center text-muted" aria-hidden />
                  <span>{copied === "pin" ? o.pinCopied : o.copyPin}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(staffUrl, "link")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-background px-3.5 text-[12px] font-medium text-foreground hover:bg-surface-strong/50"
                >
                  <span>{copied === "link" ? o.linkCopied : o.copyLink}</span>
                </button>
                <Link
                  href={`${businessStaffPath(subdomain)}?b=${encodeURIComponent(business.slug)}`}
                  className="inline-flex h-9 items-center rounded-full bg-surface-strong/80 px-3.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong"
                >
                  {o.openCounter}
                </Link>
              </div>
            </AdminSurface>
          </AdminSection>
        </div>
      </div>

      {/* Recent Validations */}
      <AdminSection
        title={o.recentTitle}
        hint={o.recentHint}
        action={
          redemptions.length > 0 ? (
            <button
              type="button"
              onClick={() => openTab("validate")}
              className="text-[12px] font-semibold text-accent hover:underline"
            >
              {o.openValidator}
            </button>
          ) : undefined
        }
      >
        {redemptions.length === 0 ? (
          <AdminEmpty
            icon={<QrCodeIcon size={20} className="flex items-center" aria-hidden />}
            title={o.recentEmptyTitle}
            detail={o.recentEmptyDetail}
          />
        ) : (
          <AdminSurface>
            <ul className="divide-y divide-line">
              {redemptions.slice(0, 6).map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold text-foreground">{entry.couponCode}</span>
                      <span className="truncate text-[13px] text-muted">{entry.couponTitle}</span>
                    </div>
                    {entry.note && <p className="mt-0.5 text-[12px] text-muted">{o.note(entry.note)}</p>}
                  </div>
                  <div className="flex items-center gap-2.5 text-[12px] text-muted">
                    <AdminBadge>{entry.validatedBy === "staff_pin" ? o.staffBadge : o.ownerBadge}</AdminBadge>
                    <span className="tabular-nums">{businessAgo(entry.redeemedAt, now, b)}</span>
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
