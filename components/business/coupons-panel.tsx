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
  AdminSurface,
} from "@/components/admin/admin-primitives";
import {
  COUPON_TEMPLATES,
  OFFER_TYPES,
  effectiveCouponState,
  evaluateOfferDraft,
  normalizeCouponCode,
  suggestCouponCode,
  type BusinessCoupon,
  type CouponStatus,
  type CouponTemplate,
  type OfferType,
} from "@/lib/business";
import { businessDay } from "@/lib/business-copy";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { ClipboardDocumentIcon } from "@heroicons-animated/react/clipboard-document";
import { PencilSquareIcon } from "@heroicons-animated/react/pencil-square";
import { PlusIcon } from "@heroicons-animated/react/plus";
import { SparklesIcon } from "@heroicons-animated/react/sparkles";
import { TicketIcon } from "@heroicons-animated/react/ticket";
import { TrashIcon } from "@heroicons-animated/react/trash";
import { useMemo, useState, type FormEvent } from "react";
import { useBusinessPortal } from "./business-shell";
import { CouponPreviewCard } from "./coupon-preview-card";
import { useBusinessCopy } from "./use-business-copy";

type FilterState = "all" | "active" | "draft" | "paused" | "expired";

type DraftForm = {
  id: string | null;
  code: string;
  offerType: OfferType;
  offerValue: string;
  title: string;
  titleEs: string;
  description: string;
  terms: string;
  status: CouponStatus;
  maxRedemptions: string;
  expiresAt: string;
};

function emptyDraft(terms: string): DraftForm {
  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return {
    id: null,
    code: suggestCouponCode("BT"),
    offerType: "percent_off",
    offerValue: "15% off",
    title: "",
    titleEs: "",
    description: "",
    terms,
    status: "active",
    maxRedemptions: "",
    expiresAt: in30Days,
  };
}

function couponToDraft(coupon: BusinessCoupon): DraftForm {
  return {
    id: coupon.id,
    code: coupon.code,
    offerType: coupon.offerType,
    offerValue: coupon.offerValue,
    title: coupon.title,
    titleEs: coupon.titleEs,
    description: coupon.description,
    terms: coupon.terms,
    status: coupon.status,
    maxRedemptions: coupon.maxRedemptions !== null ? String(coupon.maxRedemptions) : "",
    expiresAt: coupon.expiresAt ? coupon.expiresAt.slice(0, 10) : "",
  };
}

export function CouponsPanel() {
  const { business, coupons, setCoupons, now, composerOpenToken } = useBusinessPortal();
  const { locale, b, fail } = useBusinessCopy();
  const c = b.coupons;
  const [composerOpen, setComposerOpen] = useState(composerOpenToken > 0 || coupons.length === 0);
  const [draft, setDraft] = useState<DraftForm>(() => emptyDraft(c.termsPlaceholder));
  const [previewLocale, setPreviewLocale] = useState<"en" | "es">(locale);
  const [filter, setFilter] = useState<FilterState>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const quality = useMemo(
    () =>
      evaluateOfferDraft({
        title: draft.title,
        offerType: draft.offerType,
        offerValue: draft.offerValue,
        terms: draft.terms,
        expiresAt: draft.expiresAt,
      }),
    [draft.expiresAt, draft.offerType, draft.offerValue, draft.terms, draft.title],
  );

  const applyTemplate = (template: CouponTemplate) => {
    haptic("selection");
    setError(null);
    setDraft((prev) => ({
      ...prev,
      code: prev.id ? prev.code : suggestCouponCode(template.codePrefix),
      offerType: template.offerType,
      offerValue: template.offerValue,
      title: template.title,
      titleEs: template.titleEs,
      description: template.description,
      terms: template.terms,
    }));
  };

  const startNew = () => {
    haptic("selection");
    setDraft(emptyDraft(c.termsPlaceholder));
    setError(null);
    setComposerOpen(true);
  };

  const startEdit = (coupon: BusinessCoupon) => {
    haptic("selection");
    setDraft(couponToDraft(coupon));
    setError(null);
    setComposerOpen(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    haptic("selection");

    const expiresIso = draft.expiresAt ? new Date(`${draft.expiresAt}T23:59:59`).toISOString() : null;
    const payloadBody = {
      code: normalizeCouponCode(draft.code),
      offerType: draft.offerType,
      offerValue: draft.offerValue,
      title: draft.title,
      titleEs: draft.titleEs,
      description: draft.description,
      terms: draft.terms,
      status: draft.status,
      maxRedemptions: draft.maxRedemptions.trim() ? Number(draft.maxRedemptions) : null,
      expiresAt: expiresIso,
    };

    try {
      const endpoint = draft.id ? `/api/business/coupons/${encodeURIComponent(draft.id)}` : "/api/business/coupons";
      const method = draft.id ? "PATCH" : "POST";
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });
      const payload = (await response.json().catch(() => null)) as
        | { coupon?: BusinessCoupon; error?: string; code?: string }
        | null;

      if (!response.ok || !payload?.coupon) {
        setError(fail(payload?.code));
        haptic("error");
        setBusy(false);
        return;
      }

      const saved = payload.coupon;
      setCoupons((current) =>
        draft.id ? current.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...current],
      );
      setComposerOpen(false);
      setDraft(emptyDraft(c.termsPlaceholder));
      haptic("success");
    } catch {
      setError(fail("network"));
      haptic("error");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (coupon: BusinessCoupon) => {
    if (togglingId) return;
    const nextStatus: CouponStatus = coupon.status === "active" ? "paused" : "active";
    setTogglingId(coupon.id);
    haptic("selection");
    try {
      const response = await fetch(`/api/business/coupons/${encodeURIComponent(coupon.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = (await response.json().catch(() => null)) as { coupon?: BusinessCoupon } | null;
      if (response.ok && payload?.coupon) {
        setCoupons((current) => current.map((item) => (item.id === coupon.id ? payload.coupon! : item)));
        haptic("success");
      } else {
        haptic("error");
      }
    } catch {
      haptic("error");
    } finally {
      setTogglingId(null);
    }
  };

  const removeCoupon = async (couponId: string) => {
    setTogglingId(couponId);
    haptic("medium");
    try {
      const response = await fetch(`/api/business/coupons/${encodeURIComponent(couponId)}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setCoupons((current) => current.filter((item) => item.id !== couponId));
        setConfirmDeleteId(null);
        haptic("success");
      } else {
        haptic("error");
      }
    } catch {
      haptic("error");
    } finally {
      setTogglingId(null);
    }
  };

  const copyCode = async (coupon: BusinessCoupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      haptic("success");
      setCopiedId(coupon.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === coupon.id ? null : cur)), 1800);
    } catch {
      haptic("error");
    }
  };

  const counts = useMemo(() => {
    const out = { all: coupons.length, active: 0, draft: 0, paused: 0, expired: 0 };
    for (const coupon of coupons) {
      const state = effectiveCouponState(coupon, now);
      if (state === "active" || state === "scheduled") out.active += 1;
      else if (state === "draft") out.draft += 1;
      else if (state === "paused") out.paused += 1;
      else out.expired += 1;
    }
    return out;
  }, [coupons, now]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return coupons.filter((coupon) => {
      const state = effectiveCouponState(coupon, now);
      if (filter === "active" && state !== "active" && state !== "scheduled") return false;
      if (filter === "draft" && state !== "draft") return false;
      if (filter === "paused" && state !== "paused") return false;
      if (filter === "expired" && state !== "expired" && state !== "limit_reached") return false;
      if (!needle) return true;
      return (
        coupon.code.toLowerCase().includes(needle) ||
        coupon.title.toLowerCase().includes(needle) ||
        coupon.offerValue.toLowerCase().includes(needle)
      );
    });
  }, [coupons, filter, now, query]);

  const previewExpiresLabel = draft.expiresAt
    ? businessDay(`${draft.expiresAt}T12:00:00`, previewLocale)
    : null;

  return (
    <div className="space-y-8">
      {/* Guided Composer (Collapsible) */}
      <AdminSection
        title={draft.id ? c.editTitle : c.createTitle}
        hint={c.hint}
        action={
          <button
            type="button"
            onClick={() => (composerOpen ? setComposerOpen(false) : startNew())}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[12px] font-semibold text-foreground hover:bg-surface-strong/60"
          >
            {composerOpen ? (
              <span>{b.close}</span>
            ) : (
              <>
                <PlusIcon size={14} className="flex items-center" aria-hidden />
                <span>{b.newCoupon}</span>
              </>
            )}
          </button>
        }
      >
        <AdminDisclosure open={composerOpen}>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
            {/* Left: Form */}
            <AdminSurface className="p-5 sm:p-6">
              {!draft.id && (
                <div className="mb-5">
                  <p className="text-[11px] font-medium text-muted">{c.templates}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {COUPON_TEMPLATES.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => applyTemplate(template)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-foreground transition-colors hover:border-accent/50 hover:bg-accent/6"
                      >
                        <SparklesIcon size={13} className="flex items-center text-accent" aria-hidden />
                        <span>{b.templates[template.id] ?? template.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={(event) => void submitDraft(event)} className="space-y-4">
                <div>
                  <span className="block text-[12px] font-medium text-muted">{c.offerType}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {OFFER_TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => {
                          haptic("selection");
                          setDraft((prev) => ({
                            ...prev,
                            offerType: type.id,
                            offerValue: prev.offerValue || type.placeholder,
                          }));
                        }}
                        className={cn(
                          "inline-flex h-8 items-center rounded-full px-3 text-[12px] font-medium transition-colors",
                          draft.offerType === type.id
                            ? "bg-foreground text-background"
                            : "border border-line bg-background text-muted hover:text-foreground",
                        )}
                      >
                        {b.offerTypes[type.id]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="c-code" className="block text-[12px] font-medium text-muted">
                      {c.code}
                    </label>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        id="c-code"
                        required
                        maxLength={20}
                        value={draft.code}
                        onChange={(event) =>
                          setDraft((prev) => ({ ...prev, code: normalizeCouponCode(event.target.value) }))
                        }
                        placeholder={c.codePlaceholder}
                        className="h-10 w-full min-w-0 rounded-2xl border border-line bg-background px-3 font-mono text-[14px] font-semibold tracking-wider text-foreground uppercase outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          haptic("light");
                          setDraft((prev) => ({ ...prev, code: suggestCouponCode(business.slug.slice(0, 4)) }));
                        }}
                        className="h-10 shrink-0 rounded-2xl border border-line bg-background px-3 text-[12px] font-medium text-muted hover:text-foreground"
                      >
                        {c.auto}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-value" className="block text-[12px] font-medium text-muted">
                      {c.badge}
                    </label>
                    <input
                      id="c-value"
                      required
                      maxLength={36}
                      value={draft.offerValue}
                      onChange={(event) => setDraft((prev) => ({ ...prev, offerValue: event.target.value }))}
                      placeholder={c.badgePlaceholder}
                      className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="c-title" className="block text-[12px] font-medium text-muted">
                    {c.headlineEn}
                  </label>
                  <input
                    id="c-title"
                    required
                    maxLength={90}
                    value={draft.title}
                    onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
                    placeholder={c.headlineEnPlaceholder}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <div>
                  <label htmlFor="c-title-es" className="block text-[12px] font-medium text-muted">
                    {c.headlineEs}
                  </label>
                  <input
                    id="c-title-es"
                    maxLength={90}
                    value={draft.titleEs}
                    onChange={(event) => setDraft((prev) => ({ ...prev, titleEs: event.target.value }))}
                    placeholder={c.headlineEsPlaceholder}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <div>
                  <label htmlFor="c-desc" className="block text-[12px] font-medium text-muted">
                    {c.description}
                  </label>
                  <input
                    id="c-desc"
                    maxLength={260}
                    value={draft.description}
                    onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
                    placeholder={c.descriptionPlaceholder}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <div>
                  <label htmlFor="c-terms" className="block text-[12px] font-medium text-muted">
                    {c.terms}
                  </label>
                  <input
                    id="c-terms"
                    maxLength={240}
                    value={draft.terms}
                    onChange={(event) => setDraft((prev) => ({ ...prev, terms: event.target.value }))}
                    placeholder={c.termsPlaceholder}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div>
                    <label htmlFor="c-expires" className="block text-[12px] font-medium text-muted">
                      {c.expires}
                    </label>
                    <input
                      id="c-expires"
                      type="date"
                      value={draft.expiresAt}
                      onChange={(event) => setDraft((prev) => ({ ...prev, expiresAt: event.target.value }))}
                      className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3 text-[13px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-limit" className="block text-[12px] font-medium text-muted">
                      {c.max}
                    </label>
                    <input
                      id="c-limit"
                      type="number"
                      min={1}
                      max={100000}
                      value={draft.maxRedemptions}
                      onChange={(event) => setDraft((prev) => ({ ...prev, maxRedemptions: event.target.value }))}
                      placeholder={c.unlimited}
                      className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[13px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-status" className="block text-[12px] font-medium text-muted">
                      {c.initialState}
                    </label>
                    <select
                      id="c-status"
                      value={draft.status}
                      onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value as CouponStatus }))}
                      className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3 text-[13px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                    >
                      <option value="active">{c.stateActive}</option>
                      <option value="draft">{c.stateDraft}</option>
                      <option value="paused">{c.statePaused}</option>
                    </select>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="rounded-2xl border border-danger/25 bg-danger/8 px-3.5 py-2.5 text-[13px] font-medium text-danger">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="inline-flex h-10 items-center rounded-full border border-line bg-background px-4 text-[13px] font-medium text-muted hover:text-foreground"
                  >
                    {b.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-[13px] font-semibold text-background transition-transform duration-100 active:scale-[0.97] disabled:opacity-60"
                  >
                    {busy ? c.saving : draft.id ? c.update : c.saveCoupon}
                  </button>
                </div>
              </form>
            </AdminSurface>

            {/* Right: Live Rider Preview + Offer Quality Coach */}
            <div className="space-y-4">
              <AdminSurface className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold text-foreground">{c.preview}</p>
                  <div className="inline-flex rounded-full bg-surface-strong p-0.5 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setPreviewLocale("en")}
                      className={cn(
                        "rounded-full px-2.5 py-1 transition-colors",
                        previewLocale === "en" ? "bg-surface text-foreground shadow-xs" : "text-muted",
                      )}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewLocale("es")}
                      className={cn(
                        "rounded-full px-2.5 py-1 transition-colors",
                        previewLocale === "es" ? "bg-surface text-foreground shadow-xs" : "text-muted",
                      )}
                    >
                      ES
                    </button>
                  </div>
                </div>

                <CouponPreviewCard
                  className="mt-3.5"
                  businessName={business.name}
                  city={business.city}
                  offerValue={draft.offerValue}
                  title={previewLocale === "es" && draft.titleEs ? draft.titleEs : draft.title}
                  description={draft.description}
                  code={draft.code}
                  terms={draft.terms}
                  expiresLabel={previewExpiresLabel}
                  locale={previewLocale}
                />
              </AdminSurface>

              <AdminSurface className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-foreground">{b.quality.title}</p>
                  <AdminBadge
                    tone={
                      quality.score === "strong"
                        ? "accent"
                        : quality.score === "needs_polish"
                          ? "danger"
                          : "default"
                    }
                  >
                    {quality.score === "strong"
                      ? b.quality.strong
                      : quality.score === "good"
                        ? b.quality.good
                        : b.quality.needsPolish}
                  </AdminBadge>
                </div>
                {quality.tips.length === 0 ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
                    <CheckCircleIcon size={15} className="flex shrink-0 items-center text-accent" aria-hidden />
                    <span>{b.quality.clear}</span>
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-1.5 text-[12px] leading-relaxed text-muted">
                    {quality.tips.map((tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted" aria-hidden />
                        <span>{b.tips[tip]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </AdminSurface>
            </div>
          </div>
        </AdminDisclosure>
      </AdminSection>

      {/* Existing Coupons List */}
      <AdminSection
        title={c.listTitle}
        hint={c.listHint}
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <AdminSegmentedControl<FilterState>
            label={c.filterLabel}
            value={filter}
            onChange={setFilter}
            size="sm"
            options={[
              { id: "all", label: c.filters.all, count: counts.all },
              { id: "active", label: c.filters.active, count: counts.active },
              { id: "draft", label: c.filters.draft, count: counts.draft },
              { id: "paused", label: c.filters.paused, count: counts.paused },
              { id: "expired", label: c.filters.expired, count: counts.expired },
            ]}
          />

          <AdminSearchInput
            value={query}
            onChange={setQuery}
            placeholder={c.searchPlaceholder}
            ariaLabel={c.searchLabel}
            className="w-full sm:w-64"
          />
        </div>

        {filtered.length === 0 ? (
          <AdminEmpty
            icon={<TicketIcon size={20} className="flex items-center" aria-hidden />}
            title={coupons.length === 0 ? c.emptyTitle : c.noMatchTitle}
            detail={coupons.length === 0 ? c.emptyDetail : c.noMatchDetail}
          />
        ) : (
          <AdminSurface>
            <ul className="divide-y divide-line">
              {filtered.map((coupon) => {
                const state = effectiveCouponState(coupon, now);
                const stateTone =
                  state === "active"
                    ? "accent"
                    : state === "expired" || state === "limit_reached"
                      ? "danger"
                      : "default";
                const stateLabel = b.couponState[state];

                return (
                  <li key={coupon.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-line bg-background px-2 py-0.5 font-mono text-[12px] font-bold tracking-wider text-foreground">
                            {coupon.code}
                          </span>
                          <AdminBadge tone={stateTone}>{stateLabel}</AdminBadge>
                          <AdminBadge>{coupon.offerValue}</AdminBadge>
                          <span className="text-[11px] text-muted">{b.offerTypes[coupon.offerType]}</span>
                        </div>
                        <p className="mt-2 text-[15px] font-semibold tracking-[-0.015em] text-foreground">
                          {coupon.title}
                        </p>
                        {coupon.titleEs && <p className="mt-0.5 text-[12px] text-muted">ES: {coupon.titleEs}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted tabular-nums">
                          <span>{c.redeemed(coupon.redemptionsCount, coupon.maxRedemptions)}</span>
                          {coupon.expiresAt && <span>{c.ends(businessDay(coupon.expiresAt, locale))}</span>}
                          {coupon.terms && <span className="truncate max-w-[44ch]">{coupon.terms}</span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void copyCode(coupon)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-foreground hover:bg-surface-strong/50"
                        >
                          <ClipboardDocumentIcon size={13} className="flex items-center text-muted" aria-hidden />
                          <span>{copiedId === coupon.id ? b.copied : c.copyCode}</span>
                        </button>

                        <button
                          type="button"
                          disabled={togglingId === coupon.id}
                          onClick={() => void toggleStatus(coupon)}
                          className="inline-flex h-8 items-center rounded-full border border-line bg-background px-3 text-[12px] font-medium text-foreground hover:bg-surface-strong/50 disabled:opacity-50"
                        >
                          {coupon.status === "active" ? c.pause : c.activate}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(coupon)}
                          aria-label={c.editNamed(coupon.code)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-foreground hover:bg-surface-strong/50"
                        >
                          <PencilSquareIcon size={13} className="flex items-center text-muted" aria-hidden />
                          <span>{c.edit}</span>
                        </button>

                        {confirmDeleteId === coupon.id ? (
                          <button
                            type="button"
                            disabled={togglingId === coupon.id}
                            onClick={() => void removeCoupon(coupon.id)}
                            className="inline-flex h-8 items-center rounded-full bg-danger px-3 text-[12px] font-semibold text-white"
                          >
                            {c.confirmDelete}
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={c.delete(coupon.code)}
                            onClick={() => {
                              haptic("light");
                              setConfirmDeleteId(coupon.id);
                            }}
                            className="inline-flex size-8 items-center justify-center rounded-full border border-line bg-background text-muted hover:border-danger/40 hover:text-danger"
                          >
                            <TrashIcon size={14} className="flex items-center" aria-hidden />
                          </button>
                        )}
                      </div>
                    </div>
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
