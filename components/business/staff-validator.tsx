"use client";

import { AdminBadge, AdminSurface } from "@/components/admin/admin-primitives";
import { LanguageSwitch } from "@/components/wallet/language-switch";
import { ThemeSwitch } from "@/components/wallet/theme-switch";
import {
  normalizeCouponCode,
  normalizeStaffPin,
  type BusinessCoupon,
  type CouponRedemption,
  type ValidationOutcome,
} from "@/lib/business";
import { businessSectionPath } from "@/lib/business-routes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { LockClosedIcon } from "@heroicons-animated/react/lock-closed";
import { QrCodeIcon } from "@heroicons-animated/react/qr-code";
import { XCircleIcon } from "@heroicons-animated/react/x-circle";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { BusinessFooter } from "./business-footer";
import { useBusinessCopy } from "./use-business-copy";

const STORAGE_KEY = "usbordertime.staff-counter.v1";

type CounterSession = {
  slug: string;
  pin: string;
  name: string;
  city: string;
};

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSession: CounterSession | null = null;

function subscribeCounterSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCounterSession(): CounterSession | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSession;
    cachedRaw = raw;
    if (!raw) {
      cachedSession = null;
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<CounterSession>;
    cachedSession =
      parsed.slug && parsed.pin && parsed.name
        ? { slug: parsed.slug, pin: parsed.pin, name: parsed.name, city: parsed.city ?? "" }
        : null;
    return cachedSession;
  } catch {
    return null;
  }
}

function writeCounterSession(next: CounterSession | null) {
  try {
    if (next) {
      const raw = JSON.stringify(next);
      window.sessionStorage.setItem(STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedSession = next;
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedSession = null;
    }
  } catch {
    cachedSession = next;
  }
  for (const listener of listeners) listener();
}

type CheckResult = {
  outcome: ValidationOutcome;
  coupon: BusinessCoupon | null;
  redeemedJustNow?: boolean;
};

export function StaffValidator({ subdomain, host }: { subdomain: boolean; host: string }) {
  const { locale, b, fail } = useBusinessCopy();
  const s = b.staff;
  const v = b.validate;
  const params = useSearchParams();
  const initialSlug = params.get("b")?.trim().toLowerCase() ?? "";

  const storedSession = useSyncExternalStore(
    subscribeCounterSession,
    readCounterSession,
    () => null,
  );
  const session =
    storedSession && (!initialSlug || initialSlug === storedSession.slug) ? storedSession : null;

  const [slug, setSlug] = useState(initialSlug);
  const [pin, setPin] = useState("");
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"check" | "redeem" | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shiftLog, setShiftLog] = useState<CouponRedemption[]>([]);

  const unlock = async (event: FormEvent) => {
    event.preventDefault();
    if (unlockBusy) return;
    setUnlockError(null);
    setUnlockBusy(true);
    haptic("selection");

    try {
      const response = await fetch("/api/business/staff-validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim().toLowerCase(),
          pin: normalizeStaffPin(pin),
          mode: "unlock",
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { business?: { name: string; slug: string; city: string }; error?: string; code?: string }
        | null;

      if (response.status === 429) {
        setUnlockError(fail("too_many"));
        haptic("error");
        setUnlockBusy(false);
        return;
      }

      if (!response.ok || !payload?.business) {
        setUnlockError(fail(payload?.code ?? "pin"));
        haptic("error");
        setUnlockBusy(false);
        return;
      }

      const next: CounterSession = {
        slug: payload.business.slug,
        pin: normalizeStaffPin(pin),
        name: payload.business.name,
        city: payload.business.city,
      };
      writeCounterSession(next);
      setPin("");
      haptic("success");
    } catch {
      setUnlockError(fail("network"));
      haptic("error");
    } finally {
      setUnlockBusy(false);
    }
  };

  const lockCounter = () => {
    haptic("light");
    writeCounterSession(null);
    setResult(null);
    setCode("");
    setError(null);
  };

  const runCounter = async (mode: "check" | "redeem") => {
    if (!session) return;
    const normalized = normalizeCouponCode(code);
    if (!normalized) {
      setError(v.enterCode);
      return;
    }
    setBusy(mode);
    setError(null);
    haptic("selection");

    try {
      const response = await fetch("/api/business/staff-validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: session.slug,
          pin: session.pin,
          code: normalized,
          mode,
          note,
        }),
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

      if (response.status === 401) {
        lockCounter();
        setUnlockError(fail("pin_changed"));
        haptic("error");
        setBusy(null);
        return;
      }

      if (response.status === 429) {
        setError(fail("too_many"));
        haptic("error");
        setBusy(null);
        return;
      }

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

      if (payload.redemption) {
        setShiftLog((current) => [payload.redemption!, ...current]);
        setCode("");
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

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-background/82 backdrop-blur-xl backdrop-saturate-150 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            <Image
              src="/usbt-logo.png"
              alt="US Border Time"
              width={303}
              height={128}
              priority
              className="brand-logo h-5 w-auto"
            />
            <span className="border-l border-line pl-2.5 text-[13px] font-medium tracking-[-0.01em] text-muted">
              {s.badge}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {session ? (
              <button
                type="button"
                onClick={lockCounter}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-muted hover:text-foreground"
              >
                <LockClosedIcon size={14} className="flex items-center" aria-hidden />
                <span>{s.lock}</span>
              </button>
            ) : (
              <Link
                href={businessSectionPath("overview", subdomain)}
                className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-muted hover:text-foreground"
              >
                {s.ownerLogin}
              </Link>
            )}
            <LanguageSwitch className="size-9 border border-line bg-surface px-2 text-[12px]" />
            <ThemeSwitch className="size-9 border border-line bg-surface" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
        {!session ? (
          <AdminSurface className="p-6">
            <div className="inline-flex size-10 items-center justify-center rounded-2xl bg-accent/12 text-accent">
              <QrCodeIcon size={20} className="flex items-center" aria-hidden />
            </div>
            <h1 className="mt-4 text-[22px] font-bold tracking-[-0.03em] text-foreground">{s.unlockTitle}</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.unlockBody}</p>

            <form onSubmit={(event) => void unlock(event)} className="mt-5 space-y-4">
              <div>
                <label htmlFor="staff-slug" className="block text-[12px] font-medium text-muted">
                  {s.businessCode}
                </label>
                <input
                  id="staff-slug"
                  required
                  autoComplete="off"
                  value={slug}
                  onChange={(event) => setSlug(event.target.value.toLowerCase())}
                  placeholder={s.codePlaceholder}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-background px-3.5 font-mono text-[14px] text-foreground outline-none placeholder:font-sans placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              <div>
                <label htmlFor="staff-pin" className="block text-[12px] font-medium text-muted">
                  {s.storePin}
                </label>
                <input
                  id="staff-pin"
                  required
                  autoComplete="off"
                  value={pin}
                  onChange={(event) => setPin(normalizeStaffPin(event.target.value))}
                  placeholder={s.pinPlaceholder}
                  className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-background px-3.5 font-mono text-[16px] font-bold tracking-[0.16em] text-foreground uppercase outline-none placeholder:font-sans placeholder:text-[14px] placeholder:font-normal placeholder:tracking-normal placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                />
              </div>

              {unlockError && (
                <p
                  role="alert"
                  className="rounded-2xl border border-danger/25 bg-danger/8 px-3.5 py-2.5 text-[13px] font-medium text-danger"
                >
                  {unlockError}
                </p>
              )}

              <button
                type="submit"
                disabled={unlockBusy}
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-foreground px-5 text-[14px] font-semibold text-background transition-transform duration-100 active:scale-[0.98] disabled:opacity-60"
              >
                {unlockBusy ? s.unlocking : s.unlock}
              </button>
            </form>
          </AdminSurface>
        ) : (
          <div className="space-y-5">
            <AdminSurface className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-bold tracking-[-0.02em] text-foreground">{session.name}</p>
                  <p className="text-[12px] text-muted">{session.city}</p>
                </div>
                <AdminBadge tone="accent">{s.unlocked}</AdminBadge>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void runCounter("check");
                }}
                className="mt-5 space-y-3.5"
              >
                <div>
                  <label htmlFor="counter-code" className="block text-[12px] font-medium text-muted">
                    {s.customerCode}
                  </label>
                  <input
                    id="counter-code"
                    autoFocus
                    autoComplete="off"
                    value={code}
                    onChange={(event) => {
                      setCode(normalizeCouponCode(event.target.value));
                      setResult(null);
                    }}
                    placeholder={s.codeFieldPlaceholder}
                    className="mt-1.5 h-14 w-full rounded-2xl border border-line bg-background px-4 text-center font-mono text-[22px] font-bold tracking-[0.14em] text-foreground uppercase outline-none placeholder:text-[15px] placeholder:tracking-normal placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <div>
                  <label htmlFor="counter-note" className="block text-[12px] font-medium text-muted">
                    {s.note}
                  </label>
                  <input
                    id="counter-note"
                    maxLength={140}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={s.notePlaceholder}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-line bg-background px-3.5 text-[13px] text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy !== null}
                  className="inline-flex h-12 w-full items-center justify-center rounded-full bg-foreground px-5 text-[15px] font-semibold text-background transition-transform duration-100 active:scale-[0.98] disabled:opacity-60"
                >
                  {busy === "check" ? s.checking : s.check}
                </button>
              </form>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl border border-danger/25 bg-danger/8 px-3.5 py-2.5 text-[13px] font-medium text-danger"
                >
                  {error}
                </p>
              )}

              {result && (
                <div
                  className={cn(
                    "mt-5 rounded-3xl border p-4",
                    result.outcome.ok ? "border-accent/30 bg-accent/8" : "border-danger/30 bg-danger/8",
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
                      <p className="text-[16px] font-bold text-foreground">
                        {result.redeemedJustNow
                          ? s.redeemed
                          : result.outcome.ok
                            ? result.coupon?.offerValue ?? s.valid
                            : s.invalid}
                      </p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {result.outcome.ok
                          ? result.outcome.remaining === null
                            ? v.validReady
                            : v.validLeft(result.outcome.remaining)
                          : v.reasons[result.outcome.reason]}
                      </p>

                      {result.coupon && (
                        <div className="mt-3 rounded-2xl border border-line bg-background/90 px-3.5 py-2.5">
                          <p className="text-[14px] font-semibold text-foreground">
                            {locale === "es" && result.coupon.titleEs ? result.coupon.titleEs : result.coupon.title}
                          </p>
                          {result.coupon.terms && (
                            <p className="mt-0.5 text-[12px] text-muted">{result.coupon.terms}</p>
                          )}
                        </div>
                      )}

                      {result.outcome.ok && !result.redeemedJustNow && (
                        <button
                          type="button"
                          disabled={busy === "redeem"}
                          onClick={() => void runCounter("redeem")}
                          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-transform duration-100 active:scale-[0.98] disabled:opacity-60"
                        >
                          <CheckCircleIcon size={18} className="flex items-center" aria-hidden />
                          <span>{busy === "redeem" ? s.confirming : s.confirm}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </AdminSurface>

            {shiftLog.length > 0 && (
              <AdminSurface>
                <div className="border-b border-line px-5 py-3">
                  <p className="text-[13px] font-semibold text-foreground">
                    {s.shift(shiftLog.length)}
                  </p>
                </div>
                <ul className="divide-y divide-line">
                  {shiftLog.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-foreground">{entry.couponCode}</span>
                        <span className="ml-2 truncate text-muted">{entry.couponTitle}</span>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted tabular-nums">
                        {new Date(entry.redeemedAt).toLocaleTimeString(locale === "es" ? "es-MX" : "en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </AdminSurface>
            )}
          </div>
        )}
      </main>
      <BusinessFooter host={host} />
    </div>
  );
}
