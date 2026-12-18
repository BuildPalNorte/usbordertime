"use client";

import { AdminBadge, AdminSection, AdminSurface } from "@/components/admin/admin-primitives";
import { businessMoment } from "@/lib/business-copy";
import {
  BORDER_SIDES,
  BUSINESS_CATEGORIES,
  CORRIDOR_SUGGESTIONS,
  LAUNCH_INTENTS,
  businessStatusMeta,
  type BorderSide,
  type BusinessCategory,
  type BusinessPartner,
  type LaunchIntent,
} from "@/lib/business";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { defaultPhoneCountry } from "@/lib/phone";
import { useState, type FormEvent } from "react";
import { useBusinessPortal } from "./business-shell";
import { PhoneInput } from "./phone-input";
import { useBusinessCopy } from "./use-business-copy";

export function ProfilePanel() {
  const { business, setBusiness } = useBusinessPortal();
  const { locale, b, fail } = useBusinessCopy();
  const p = b.profile;
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState<BusinessCategory>(business.category);
  const [borderSide, setBorderSide] = useState<BorderSide>(business.borderSide);
  const [city, setCity] = useState(business.city);
  const [corridor, setCorridor] = useState(business.corridor);
  const [address, setAddress] = useState(business.address);
  const [whatsapp, setWhatsapp] = useState(business.whatsapp);
  const [contactPhone, setContactPhone] = useState(business.contactPhone);
  const [website, setWebsite] = useState(business.website);
  const [hours, setHours] = useState(business.hours);
  const [firstOfferIdea, setFirstOfferIdea] = useState(business.firstOfferIdea);
  const [launchIntent, setLaunchIntent] = useState<LaunchIntent>(business.launchIntent);
  const [partnerRep, setPartnerRep] = useState(business.partnerRep);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = b.status[business.status];
  const statusTone = businessStatusMeta(business.status).tone;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setSaved(false);
    setBusy(true);
    haptic("selection");

    try {
      const response = await fetch("/api/business/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          borderSide,
          city,
          corridor,
          address,
          whatsapp,
          contactPhone,
          website,
          hours,
          firstOfferIdea,
          launchIntent,
          partnerRep,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { business?: BusinessPartner; error?: string; code?: string }
        | null;
      if (!response.ok || !payload?.business) {
        setError(fail(payload?.code));
        haptic("error");
      } else {
        setBusiness(payload.business);
        setSaved(true);
        haptic("success");
        window.setTimeout(() => setSaved(false), 3000);
      }
    } catch {
      setError(fail("network"));
      haptic("error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <AdminSurface className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <AdminBadge tone={statusTone}>{status.label}</AdminBadge>
            <AdminBadge>{p.code(business.slug)}</AdminBadge>
            {business.partnerRep && <AdminBadge>{p.rep(business.partnerRep)}</AdminBadge>}
          </div>
          <p className="text-[12px] text-muted tabular-nums">
            {p.joined(businessMoment(business.createdAt, locale))}
          </p>
        </div>
      </AdminSurface>

      <form onSubmit={(event) => void save(event)} className="space-y-6">
        <AdminSection
          title={p.storeTitle}
          hint={p.storeHint}
        >
          <AdminSurface className="overflow-visible p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prof-name" className="block text-[12px] font-medium text-muted">
                  {p.name}
                </label>
                <input
                  id="prof-name"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="block text-[12px] font-medium text-muted">{p.category}</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {BUSINESS_CATEGORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        haptic("selection");
                        setCategory(item.id);
                      }}
                      className={cn(
                        "inline-flex h-8 items-center rounded-full px-3 text-[12px] font-medium transition-colors",
                        category === item.id
                          ? "bg-foreground text-background"
                          : "border border-line bg-background text-muted hover:text-foreground",
                      )}
                    >
                      {b.categories[item.id]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="block text-[12px] font-medium text-muted">{p.side}</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {BORDER_SIDES.map((side) => (
                    <button
                      key={side.id}
                      type="button"
                      onClick={() => {
                        haptic("selection");
                        setBorderSide(side.id);
                      }}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors",
                        borderSide === side.id
                          ? "bg-accent/14 text-accent ring-1 ring-accent/40"
                          : "border border-line bg-background text-muted hover:text-foreground",
                      )}
                    >
                      {b.sides[side.id].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="prof-city" className="block text-[12px] font-medium text-muted">
                  {p.city}
                </label>
                <input
                  id="prof-city"
                  required
                  maxLength={60}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div>
                <label htmlFor="prof-corridor" className="block text-[12px] font-medium text-muted">
                  {p.corridor}
                </label>
                <input
                  id="prof-corridor"
                  maxLength={100}
                  list="corridor-options"
                  value={corridor}
                  onChange={(event) => setCorridor(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
                <datalist id="corridor-options">
                  {CORRIDOR_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prof-address" className="block text-[12px] font-medium text-muted">
                  {p.address}
                </label>
                <input
                  id="prof-address"
                  maxLength={160}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div>
                <label htmlFor="prof-whatsapp" className="block text-[12px] font-medium text-muted">
                  {p.whatsapp}
                </label>
                <PhoneInput
                  id="prof-whatsapp"
                  value={whatsapp}
                  onChange={setWhatsapp}
                  defaultCountry={defaultPhoneCountry(borderSide, locale)}
                  size="md"
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-[12px] font-medium text-muted">
                  {p.phone}
                </label>
                <PhoneInput
                  id="prof-phone"
                  value={contactPhone}
                  onChange={setContactPhone}
                  defaultCountry={defaultPhoneCountry(borderSide, locale)}
                  size="md"
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="prof-hours" className="block text-[12px] font-medium text-muted">
                  {p.hours}
                </label>
                <input
                  id="prof-hours"
                  maxLength={120}
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div>
                <label htmlFor="prof-website" className="block text-[12px] font-medium text-muted">
                  {p.website}
                </label>
                <input
                  id="prof-website"
                  maxLength={160}
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                  placeholder={p.websitePlaceholder}
                  className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>
            </div>
          </AdminSurface>
        </AdminSection>

        <AdminSection title={p.prefsTitle} hint={p.prefsHint}>
          <AdminSurface className="p-5 sm:p-6">
            <div className="space-y-4">
              <div>
                <span className="block text-[12px] font-medium text-muted">{p.readiness}</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LAUNCH_INTENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        haptic("selection");
                        setLaunchIntent(item.id);
                      }}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full px-3.5 text-[12px] font-medium transition-colors",
                        launchIntent === item.id
                          ? "bg-foreground text-background"
                          : "border border-line bg-background text-muted hover:text-foreground",
                      )}
                    >
                      {b.intents[item.id].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="prof-idea" className="block text-[12px] font-medium text-muted">
                  {p.idea}
                </label>
                <textarea
                  id="prof-idea"
                  rows={3}
                  maxLength={300}
                  value={firstOfferIdea}
                  onChange={(event) => setFirstOfferIdea(event.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-line bg-background px-3.5 py-2.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div>
                <label htmlFor="prof-rep" className="block text-[12px] font-medium text-muted">
                  {p.repLabel}
                </label>
                <input
                  id="prof-rep"
                  maxLength={60}
                  value={partnerRep}
                  onChange={(event) => setPartnerRep(event.target.value)}
                  className="mt-1.5 h-10 w-full max-w-md rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>
            </div>
          </AdminSurface>
        </AdminSection>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-[13px] font-medium text-danger"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[13px] font-medium text-accent">{saved ? b.saved : ""}</div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-[13px] font-semibold text-background transition-transform duration-100 active:scale-[0.97] disabled:opacity-60"
          >
            {busy ? b.saving : b.save}
          </button>
        </div>
      </form>
    </div>
  );
}
