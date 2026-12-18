"use client";

import { REDUCED, SPRING } from "@/components/wallet/motion";
import { GoogleMark } from "@/components/wallet/sign-in-screen";
import { LanguageSwitch } from "@/components/wallet/language-switch";
import { ThemeSwitch } from "@/components/wallet/theme-switch";
import { authClient } from "@/lib/auth/client";
import { businessStaffPath } from "@/lib/business-routes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { currentCallbackURL } from "@/lib/routes";
import { CheckCircleIcon } from "@heroicons-animated/react/check-circle";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { CouponPreviewCard } from "./coupon-preview-card";
import { BusinessFooter } from "./business-footer";
import { useBusinessCopy } from "./use-business-copy";

type PreviewMode = "rider" | "counter";

export function BusinessSignIn({
  subdomain,
  host,
}: {
  subdomain: boolean;
  host: string;
}) {
  const { locale, b } = useBusinessCopy();
  const s = b.signIn;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("rider");
  const busyRef = useRef(false);
  const reduce = useReducedMotion();

  const signIn = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    haptic("selection");
    setBusy(true);
    setFailed(false);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: currentCallbackURL(),
      errorCallbackURL: `${window.location.pathname}?sign-in=failed`,
    });
    if (error) {
      busyRef.current = false;
      setBusy(false);
      setFailed(true);
      haptic("error");
    }
  };

  const staffHref = businessStaffPath(subdomain);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background text-foreground">
      {/* Translucent top bar: brand mark and quiet utilities, zero pills */}
      <header
        className={cn(
          "sticky top-0 z-20 pt-[env(safe-area-inset-top)]",
          "bg-background/78 backdrop-blur-xl backdrop-saturate-180",
          "[@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/usbt-logo.png"
              alt="US Border Time"
              width={303}
              height={128}
              priority
              className="brand-logo h-5 w-auto sm:h-[22px]"
            />
            <span className="border-l border-line pl-3 text-[13px] font-medium tracking-[-0.01em] text-muted">
              {b.brand}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href={staffHref}
              className="text-[13px] font-medium text-muted transition-colors duration-150 hover:text-foreground active:opacity-70"
            >
              {b.staffCounter}
            </Link>
            <LanguageSwitch className="size-9 px-2.5 text-[12px]" />
            <ThemeSwitch className="size-9" />
          </div>
        </div>
      </header>

      {/* Main asymmetric split */}
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col justify-center px-5 pt-8 pb-12 sm:px-8 lg:pt-12 lg:pb-16">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          {/* Left: Direct typographic entry & primary sign-in */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? REDUCED : SPRING.move}
            className="min-w-0"
          >
            <h1 className="max-w-[16ch] text-[38px] leading-[1.03] font-bold tracking-[-0.042em] text-balance text-foreground sm:text-[48px] lg:text-[54px]">
              {s.headline}
            </h1>

            <p className="mt-5 max-w-[42ch] text-[16px] leading-[1.55] text-muted sm:text-[17px]">{s.body}</p>

            {/* Primary CTA: instant press response, single intent */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={busy}
                aria-busy={busy}
                onClick={() => void signIn()}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-full bg-foreground px-6 text-[14px] font-semibold whitespace-nowrap text-background transition-transform duration-100 ease-out hover:opacity-92 active:scale-[0.97] disabled:opacity-60"
              >
                <GoogleMark />
                <span>{busy ? b.openingGoogle : b.continueGoogle}</span>
              </button>

              <Link
                href={staffHref}
                className="inline-flex h-12 items-center text-[14px] font-medium whitespace-nowrap text-muted transition-colors duration-150 hover:text-foreground active:opacity-70"
              >
                {s.staffLink}
              </Link>
            </div>

            {failed && (
              <p role="alert" className="mt-4 text-[13px] font-medium text-danger">
                {b.googleFailed}
              </p>
            )}

            {/* Quiet two-point structural breakdown: spacing and weight instead of boxed cards */}
            <div className="mt-12 grid gap-6 border-t border-line pt-7 sm:grid-cols-2 sm:gap-8">
              <div>
                <p className="text-[14px] font-semibold tracking-[-0.015em] text-foreground">{s.waitlistTitle}</p>
                <p className="mt-1.5 text-[13px] leading-[1.55] text-muted">{s.waitlistBody}</p>
              </div>

              <div>
                <p className="text-[14px] font-semibold tracking-[-0.015em] text-foreground">{s.registerTitle}</p>
                <p className="mt-1.5 text-[13px] leading-[1.55] text-muted">{s.registerBody}</p>
              </div>
            </div>
          </motion.div>

          {/* Right: Live interactive preview of the actual coupon & counter confirmation */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? REDUCED : { ...SPRING.move, delay: 0.06 }}
            className="min-w-0"
          >
            {/* Web glassmorphism approximation with solid-fill reduced-transparency fallback */}
            <div
              className={cn(
                "rounded-[28px] border border-line p-5 sm:p-6",
                "bg-surface/82 backdrop-blur-2xl backdrop-saturate-150",
                "shadow-[0_24px_64px_-32px_rgb(15_17_21/0.18),inset_0_1px_0_rgb(255_255_255/0.35)]",
                "dark:shadow-[0_28px_72px_-28px_rgb(0_0_0/0.55),inset_0_1px_0_rgb(255_255_255/0.06)]",
                "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
              )}
            >
              {/* Tactile segmented toggle with critically damped spring thumb */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-medium text-muted">{s.sample}</span>
                <div
                  role="tablist"
                  aria-label={s.previewLabel}
                  className="inline-flex items-center rounded-full bg-surface-strong p-1"
                >
                  {(
                    [
                      { id: "rider", label: s.riderView },
                      { id: "counter", label: s.counterView },
                    ] as const
                  ).map((item) => {
                    const active = previewMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          if (active) return;
                          haptic("selection");
                          setPreviewMode(item.id);
                        }}
                        className={cn(
                          "relative h-7 rounded-full px-3 text-[12px] font-medium whitespace-nowrap transition-transform duration-100 ease-out active:scale-[0.97]",
                          active ? "text-foreground" : "text-muted hover:text-foreground",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="business-signin-preview-tab"
                            aria-hidden
                            className="absolute inset-0 rounded-full bg-surface shadow-xs"
                            transition={reduce ? REDUCED : SPRING.snap}
                          />
                        )}
                        <span className="relative">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 min-h-[246px]">
                <AnimatePresence mode="wait" initial={false}>
                  {previewMode === "rider" ? (
                    <motion.div
                      key="rider"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={reduce ? REDUCED : SPRING.snap}
                    >
                      <CouponPreviewCard
                        businessName="Café del Puente"
                        city="Matamoros"
                        offerValue="2x1"
                        title={s.sampleTitle}
                        description={s.sampleBody}
                        code="CAFE-2X1"
                        terms={s.sampleTerms}
                        expiresLabel={s.sampleExpires}
                        locale={locale}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="counter"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={reduce ? REDUCED : SPRING.snap}
                      className="rounded-3xl border border-line bg-background p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[12px] font-medium text-muted">{s.counterCode}</p>
                          <p className="mt-1 font-mono text-[22px] font-bold tracking-[0.1em] text-foreground">
                            CAFE-2X1
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-[12px] font-semibold text-accent">
                          <CheckCircleIcon size={14} className="flex items-center" aria-hidden />
                          {s.valid}
                        </span>
                      </div>

                      <div className="mt-4 rounded-2xl border border-line bg-surface px-3.5 py-3">
                        <p className="text-[14px] font-semibold text-foreground">{s.sampleTitle}</p>
                        <p className="mt-0.5 text-[12px] text-muted">{s.counterDetail}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 text-[12px] text-muted">
                        <span>{s.counterFoot}</span>
                        <span className="shrink-0 font-semibold text-accent">{s.ready}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      <BusinessFooter host={host} />
    </div>
  );
}
