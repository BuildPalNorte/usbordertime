"use client";

import {
  AdminDisclosure,
  AdminSearchInput,
  AdminSegmentedControl,
} from "@/components/admin/admin-controls";
import {
  AdminBadge,
  AdminEmpty,
  AdminSection,
  AdminStatStrip,
  AdminSurface,
} from "@/components/admin/admin-primitives";
import { formatAgo, formatMoment } from "@/lib/admin-time";
import {
  borderSideLabel,
  categoryLabel,
  whatsappLink,
  type AdminBusinessSummary,
  type BusinessStatus,
} from "@/lib/business";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowTopRightOnSquareIcon } from "@heroicons-animated/react/arrow-top-right-on-square";
import { BuildingStorefrontIcon } from "@heroicons-animated/react/building-storefront";
import { ChevronDownIcon } from "@heroicons-animated/react/chevron-down";
import { useMemo, useState } from "react";

type StatusFilter = "all" | BusinessStatus;

export function BusinessesPanel({
  initialBusinesses,
  now,
}: {
  initialBusinesses: AdminBusinessSummary[];
  now: number;
}) {
  const [businesses, setBusinesses] = useState<AdminBusinessSummary[]>(initialBusinesses);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const out = { all: businesses.length, waitlisted: 0, approved: 0, live: 0, paused: 0 };
    for (const biz of businesses) {
      out[biz.status] += 1;
    }
    return out;
  }, [businesses]);

  const totals = useMemo(() => {
    let coupons = 0;
    let activeCoupons = 0;
    let redemptions = 0;
    for (const biz of businesses) {
      coupons += biz.couponCount;
      activeCoupons += biz.activeCouponCount;
      redemptions += biz.redemptionCount;
    }
    return { coupons, activeCoupons, redemptions };
  }, [businesses]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return businesses.filter((biz) => {
      if (filter !== "all" && biz.status !== filter) return false;
      if (!needle) return true;
      return (
        biz.name.toLowerCase().includes(needle) ||
        biz.city.toLowerCase().includes(needle) ||
        biz.corridor.toLowerCase().includes(needle) ||
        biz.ownerEmail.toLowerCase().includes(needle) ||
        biz.partnerRep.toLowerCase().includes(needle) ||
        biz.slug.toLowerCase().includes(needle)
      );
    });
  }, [businesses, filter, query]);

  const updateStatus = async (id: string, status: BusinessStatus) => {
    if (updatingId) return;
    setUpdatingId(id);
    setError(null);
    haptic("selection");
    try {
      const response = await fetch("/api/admin/businesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { business?: { status: BusinessStatus }; error?: string }
        | null;
      if (!response.ok || !payload?.business) {
        setError(payload?.error ?? "Could not update business status.");
        haptic("error");
      } else {
        setBusinesses((current) =>
          current.map((item) => (item.id === id ? { ...item, status: payload.business!.status } : item)),
        );
        haptic("success");
      }
    } catch {
      setError("Network error while updating status.");
      haptic("error");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <AdminStatStrip
        columns={4}
        items={[
          {
            label: "Waitlisted",
            value: counts.waitlisted,
            detail: "Awaiting partner review",
            emphasis: counts.waitlisted > 0 ? "accent" : "default",
            onClick: () => setFilter("waitlisted"),
          },
          {
            label: "Approved & live",
            value: counts.approved + counts.live,
            detail: `${counts.live} live · ${counts.approved} approved`,
            onClick: () => setFilter("live"),
          },
          {
            label: "Coupons drafted",
            value: totals.coupons,
            detail: `${totals.activeCoupons} active right now`,
          },
          {
            label: "Counter validations",
            value: totals.redemptions,
            detail: `Across ${businesses.length} partner${businesses.length === 1 ? "" : "s"}`,
          },
        ]}
      />

      <AdminSection
        title="Partner pipeline"
        hint="Businesses that applied at business.usbordertime.com. Expand any row to read their offer idea, contact them on WhatsApp, or change approval status."
        action={
          <a
            href="/business"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/60"
          >
            <span>Open business portal</span>
            <ArrowTopRightOnSquareIcon size={13} className="flex items-center text-muted" aria-hidden />
          </a>
        }
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <AdminSegmentedControl<StatusFilter>
            label="Filter businesses by status"
            value={filter}
            onChange={setFilter}
            size="sm"
            options={[
              { id: "all", label: "All", count: counts.all },
              { id: "waitlisted", label: "Waitlisted", count: counts.waitlisted },
              { id: "approved", label: "Approved", count: counts.approved },
              { id: "live", label: "Live", count: counts.live },
              { id: "paused", label: "Paused", count: counts.paused },
            ]}
          />

          <AdminSearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search name, city, rep, or email"
            ariaLabel="Search businesses"
            className="w-full sm:w-72"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3.5 rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-[13px] font-medium text-danger"
          >
            {error}
          </div>
        )}

        {filtered.length === 0 ? (
          <AdminEmpty
            icon={<BuildingStorefrontIcon size={20} className="flex items-center" aria-hidden />}
            title={businesses.length === 0 ? "No business applications yet" : "No businesses match this filter"}
            detail={
              businesses.length === 0
                ? "Share business.usbordertime.com with local shops so they can join the waitlist and start building coupons."
                : "Try clearing the search or picking a different status."
            }
          />
        ) : (
          <AdminSurface>
            <ul className="divide-y divide-line">
              {filtered.map((biz) => {
                const open = expandedId === biz.id;
                const wa = whatsappLink(biz.whatsapp);
                const statusTone =
                  biz.status === "live" || biz.status === "approved"
                    ? "accent"
                    : biz.status === "paused"
                      ? "danger"
                      : "default";

                return (
                  <li key={biz.id} className="px-5 py-4">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => {
                        haptic("light");
                        setExpandedId(open ? null : biz.id);
                      }}
                      className="flex w-full items-start justify-between gap-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold tracking-[-0.015em] text-foreground">
                            {biz.name}
                          </span>
                          <AdminBadge tone={statusTone}>{biz.status}</AdminBadge>
                          <AdminBadge>{categoryLabel(biz.category)}</AdminBadge>
                          {biz.partnerRep && <AdminBadge>Rep: {biz.partnerRep}</AdminBadge>}
                        </div>
                        <p className="mt-1 text-[13px] text-muted">
                          {biz.city} ({borderSideLabel(biz.borderSide)}) · {biz.corridor || "No corridor"} ·{" "}
                          {biz.ownerEmail}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted tabular-nums">
                          <span>
                            {biz.couponCount} coupon{biz.couponCount === 1 ? "" : "s"} ({biz.activeCouponCount} active)
                          </span>
                          <span>
                            {biz.redemptionCount} validation{biz.redemptionCount === 1 ? "" : "s"}
                          </span>
                          <span title={formatMoment(biz.createdAt, now)}>
                            Applied {formatAgo(biz.createdAt, now)}
                          </span>
                        </div>
                      </div>

                      <ChevronDownIcon
                        size={16}
                        aria-hidden
                        className={cn(
                          "mt-1 flex shrink-0 items-center text-muted transition-transform duration-200",
                          open && "rotate-180",
                        )}
                      />
                    </button>

                    <AdminDisclosure open={open}>
                      <div className="mt-4 space-y-4 border-t border-line pt-4">
                        <div className="grid gap-3 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <p className="text-[11px] font-medium text-muted">Owner</p>
                            <p className="mt-0.5 font-medium text-foreground">{biz.ownerName}</p>
                            <p className="text-[12px] text-muted">{biz.ownerEmail}</p>
                          </div>

                          <div>
                            <p className="text-[11px] font-medium text-muted">WhatsApp / Phone</p>
                            <p className="mt-0.5 text-foreground">
                              {biz.whatsapp || biz.contactPhone || "Not provided"}
                            </p>
                            {wa && (
                              <a
                                href={wa}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
                              >
                                Message on WhatsApp
                                <ArrowTopRightOnSquareIcon size={12} className="flex items-center" aria-hidden />
                              </a>
                            )}
                          </div>

                          <div>
                            <p className="text-[11px] font-medium text-muted">Location & Hours</p>
                            <p className="mt-0.5 text-foreground">{biz.address || "No street address"}</p>
                            <p className="text-[12px] text-muted">{biz.hours || "No hours listed"}</p>
                          </div>
                        </div>

                        {biz.firstOfferIdea && (
                          <div className="rounded-2xl border border-line bg-background px-4 py-3">
                            <p className="text-[11px] font-medium text-muted">First offer idea ({biz.launchIntent})</p>
                            <p className="mt-1 text-[13px] leading-relaxed text-foreground">{biz.firstOfferIdea}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="font-mono text-[12px] text-muted">slug: {biz.slug}</span>

                          <div className="flex flex-wrap items-center gap-2">
                            {(["waitlisted", "approved", "live", "paused"] as const).map((next) => {
                              const current = biz.status === next;
                              return (
                                <button
                                  key={next}
                                  type="button"
                                  disabled={current || updatingId === biz.id}
                                  onClick={() => void updateStatus(biz.id, next)}
                                  className={cn(
                                    "inline-flex h-8 items-center rounded-full px-3 text-[12px] font-semibold capitalize transition-colors disabled:opacity-50",
                                    current
                                      ? "bg-foreground text-background"
                                      : "border border-line bg-background text-foreground hover:bg-surface-strong/60",
                                  )}
                                >
                                  {next}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </AdminDisclosure>
                  </li>
                );
              })}
            </ul>
          </AdminSurface>
        )}
      </AdminSection>
    </div>
  );
}
