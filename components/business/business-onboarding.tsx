"use client";

import { REDUCED, SPRING } from "@/components/wallet/motion";
import {
  BORDER_SIDES,
  BUSINESS_CATEGORIES,
  CORRIDOR_SUGGESTIONS,
  LAUNCH_INTENTS,
  slugFromBusinessName,
  type BorderSide,
  type BusinessCategory,
  type BusinessPartner,
  type LaunchIntent,
} from "@/lib/business";
import {
  CITY_PRESETS_BY_SIDE,
  ONBOARDING_STEPS,
  businessOnboardingStore,
  corridorForCity,
  firstNameFromViewer,
  previewCouponCode,
  validateOnboardingStep,
  type OnboardingDraft,
  type OnboardingStepId,
} from "@/lib/business-onboarding";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowLeftIcon, type ArrowLeftIconHandle } from "@heroicons-animated/react/arrow-left";
import { ArrowRightIcon, type ArrowRightIconHandle } from "@heroicons-animated/react/arrow-right";
import { BanknotesIcon } from "@heroicons-animated/react/banknotes";
import { BoltIcon } from "@heroicons-animated/react/bolt";
import { BriefcaseIcon } from "@heroicons-animated/react/briefcase";
import { CakeIcon } from "@heroicons-animated/react/cake";
import { CalendarDaysIcon } from "@heroicons-animated/react/calendar-days";
import { EyeIcon } from "@heroicons-animated/react/eye";
import { GlobeAmericasIcon } from "@heroicons-animated/react/globe-americas";
import { HeartIcon } from "@heroicons-animated/react/heart";
import { MapPinIcon as AnimatedMapPinIcon } from "@heroicons-animated/react/map-pin";
import {
  PencilSquareIcon,
  type PencilSquareIconHandle,
} from "@heroicons-animated/react/pencil-square";
import { RocketLaunchIcon } from "@heroicons-animated/react/rocket-launch";
import { ShoppingBagIcon } from "@heroicons-animated/react/shopping-bag";
import { Squares2X2Icon } from "@heroicons-animated/react/squares-2x2";
import { TruckIcon } from "@heroicons-animated/react/truck";
import {
  BuildingStorefrontIcon,
  CheckIcon,
  ClockIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import { defaultPhoneCountry } from "@/lib/phone";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type RefAttributes,
} from "react";
import { CouponPreviewCard } from "./coupon-preview-card";
import { PhoneInput } from "./phone-input";
import { useBusinessCopy } from "./use-business-copy";

type AnimatedIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type AnimatedIconComponent = ForwardRefExoticComponent<
  HTMLAttributes<HTMLDivElement> & { size?: number } & RefAttributes<AnimatedIconHandle>
>;

const CATEGORY_ICONS: Record<BusinessCategory, AnimatedIconComponent> = {
  food_drink: CakeIcon,
  pharmacy_health: HeartIcon,
  currency_exchange: BanknotesIcon,
  fuel_auto: BoltIcon,
  retail_shopping: ShoppingBagIcon,
  parking_transport: TruckIcon,
  services: BriefcaseIcon,
  other: Squares2X2Icon,
};

const INTENT_ICONS: Record<LaunchIntent, AnimatedIconComponent> = {
  ready_now: RocketLaunchIcon,
  soon: CalendarDaysIcon,
  exploring: EyeIcon,
};

const SIDE_CODES: Record<BorderSide, string> = {
  mx: "MX",
  us: "US",
  both: "MX · US",
};

/**
 * Guided step-by-step partner onboarding rendered directly inside `BusinessShell`.
 * Draft progress persists in `businessOnboardingStore` so the sidebar stays in sync.
 */
export function BusinessOnboarding({
  viewer,
  onComplete,
}: {
  viewer: { id: string; name: string; email: string };
  onComplete: (business: BusinessPartner) => void;
}) {
  const { locale, b, fail } = useBusinessCopy();
  const o = b.onboarding;
  const reduce = useReducedMotion();

  const stored = useSyncExternalStore(
    businessOnboardingStore.subscribe,
    () => businessOnboardingStore.getSnapshot(viewer.id),
    businessOnboardingStore.getServerSnapshot,
  );
  const { step, maxReached, draft } = stored;

  const [direction, setDirection] = useState<1 | -1>(1);
  const [returnToReview, setReturnToReview] = useState(false);
  const [corridorTouched, setCorridorTouched] = useState(false);
  const [repExpanded, setRepExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completedName, setCompletedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const backIconRef = useRef<ArrowLeftIconHandle>(null);
  const nextIconRef = useRef<ArrowRightIconHandle>(null);
  const handoffTimerRef = useRef<number | null>(null);

  const done = completedName !== null;
  const showRepField = repExpanded || draft.partnerRep.trim().length > 0;
  const stepIndex = ONBOARDING_STEPS.indexOf(step);
  const progress = done ? 1 : (stepIndex + 1) / ONBOARDING_STEPS.length;
  const firstName = useMemo(
    () => firstNameFromViewer(viewer.name, viewer.email),
    [viewer.email, viewer.name],
  );
  const displayBizName = draft.name.trim() || o.namePlaceholder;

  useEffect(() => {
    return () => {
      if (handoffTimerRef.current !== null) {
        window.clearTimeout(handoffTimerRef.current);
      }
    };
  }, []);

  // Gently focus the name input on desktop pointers when entering Step 1.
  useEffect(() => {
    if (step !== "name" || done) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
      const id = window.setTimeout(() => nameInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [done, step]);

  const scrollTop = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }
  }, [reduce]);

  const patch = useCallback(
    (next: Partial<OnboardingDraft>) => {
      setError(null);
      businessOnboardingStore.update(viewer.id, (current) => ({
        ...current,
        draft: { ...current.draft, ...next },
      }));
    },
    [viewer.id],
  );

  const goToStep = useCallback(
    (target: OnboardingStepId, options?: { fromReviewEdit?: boolean }) => {
      const targetIdx = ONBOARDING_STEPS.indexOf(target);
      if (targetIdx === -1 || target === step) return;
      setDirection(targetIdx > stepIndex ? 1 : -1);
      setError(null);
      businessOnboardingStore.update(viewer.id, (current) => ({
        ...current,
        step: target,
        maxReached: Math.max(current.maxReached, targetIdx),
      }));
      if (options?.fromReviewEdit) {
        setReturnToReview(true);
      } else if (target === "review") {
        setReturnToReview(false);
      }
      scrollTop();
    },
    [scrollTop, step, stepIndex, viewer.id],
  );

  const handleCityChange = useCallback(
    (nextCity: string, fromPreset = false) => {
      setError(null);
      businessOnboardingStore.update(viewer.id, (current) => {
        const matched = corridorForCity(nextCity);
        const shouldAutoCorridor =
          Boolean(matched) && (fromPreset || !corridorTouched || !current.draft.corridor.trim());
        return {
          ...current,
          draft: {
            ...current.draft,
            city: nextCity,
            corridor: shouldAutoCorridor && matched ? matched : current.draft.corridor,
          },
        };
      });
      if (fromPreset) {
        setCorridorTouched(false);
      }
    },
    [corridorTouched, viewer.id],
  );

  const submitApplication = useCallback(async () => {
    if (busy || done) return;
    const issue = validateOnboardingStep("review", draft);
    if (issue) {
      setError(fail(issue));
      haptic("error");
      return;
    }

    setBusy(true);
    setError(null);
    haptic("selection");
    try {
      const response = await fetch("/api/business/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name,
          category: draft.category,
          borderSide: draft.borderSide,
          city: draft.city,
          corridor: draft.corridor || corridorForCity(draft.city) || draft.city,
          address: draft.address,
          whatsapp: draft.whatsapp,
          hours: draft.hours,
          firstOfferIdea: draft.firstOfferIdea,
          launchIntent: draft.launchIntent,
          partnerRep: draft.partnerRep,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { business?: BusinessPartner; error?: string; code?: string }
        | null;
      if (!response.ok || !payload?.business) {
        setError(fail(payload?.code));
        setBusy(false);
        haptic("error");
        return;
      }
      const created = payload.business;
      setCompletedName(created.name);
      businessOnboardingStore.clear(viewer.id);
      haptic("success");
      handoffTimerRef.current = window.setTimeout(
        () => onComplete(created),
        reduce ? 260 : 880,
      );
    } catch {
      setError(fail("network"));
      setBusy(false);
      haptic("error");
    }
  }, [busy, done, draft, fail, onComplete, reduce, viewer.id]);

  const advance = useCallback(() => {
    if (busy || done) return;
    const issue = validateOnboardingStep(step, draft);
    if (issue) {
      setError(fail(issue));
      haptic("error");
      return;
    }
    if (step === "review") {
      void submitApplication();
      return;
    }
    haptic("selection");
    if (returnToReview) {
      goToStep("review");
      return;
    }
    const nextStep = ONBOARDING_STEPS[stepIndex + 1];
    if (nextStep) goToStep(nextStep);
  }, [busy, done, draft, fail, goToStep, returnToReview, step, stepIndex, submitApplication]);

  const goBack = useCallback(() => {
    if (busy || done || stepIndex <= 0) return;
    haptic("light");
    if (returnToReview) {
      goToStep("review");
      return;
    }
    const prevStep = ONBOARDING_STEPS[stepIndex - 1];
    if (prevStep) goToStep(prevStep);
  }, [busy, done, goToStep, returnToReview, stepIndex]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    advance();
  };

  const orderedCorridors = useMemo(() => {
    const matched = corridorForCity(draft.city);
    const list = CORRIDOR_SUGGESTIONS.slice(0, 6);
    if (!matched) return list;
    return [matched, ...list.filter((item) => item !== matched)].slice(0, 6);
  }, [draft.city]);

  const slugPreview = useMemo(
    () => (draft.name.trim().length >= 2 ? slugFromBusinessName(draft.name) : null),
    [draft.name],
  );

  const previewTitle =
    draft.firstOfferIdea.trim() || o.offerIdeas[draft.category][0] || b.signIn.sampleTitle;
  const previewCode = useMemo(
    () => previewCouponCode(draft.name, draft.category),
    [draft.category, draft.name],
  );

  const canAdvance = validateOnboardingStep(step, draft) === null;
  const primaryLabel =
    step === "review"
      ? busy
        ? o.submitting
        : o.submit
      : returnToReview
        ? o.returnToReview
        : o.continue;

  const slideVariants = {
    enter: (dir: 1 | -1) => (reduce ? { opacity: 0 } : { opacity: 0, x: dir * 20 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: 1 | -1) => (reduce ? { opacity: 0 } : { opacity: 0, x: dir * -16 }),
  };

  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col items-center justify-center py-16 text-center">
        <div className="relative grid size-16 shrink-0 place-items-center">
          {!reduce &&
            [0, 1, 2].map((ring) => (
              <motion.span
                key={ring}
                aria-hidden
                initial={{ opacity: 0.45, scale: 1 }}
                animate={{ opacity: 0, scale: 3.1 }}
                transition={{
                  duration: 1.5,
                  ease: [0.16, 1, 0.3, 1],
                  delay: 0.12 + ring * 0.22,
                }}
                className="absolute inset-0 rounded-full border-2 border-accent"
              />
            ))}
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduce ? REDUCED : SPRING.pop}
            className="relative grid size-16 place-items-center rounded-full bg-accent text-accent-ink"
          >
            <DrawnCheck draw={!reduce} />
          </motion.div>
        </div>

        <motion.h1
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduce ? REDUCED : { ...SPRING.move, delay: 0.08 }}
          className="mt-6 text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
        >
          {o.doneTitle(completedName)}
        </motion.h1>
        <motion.p
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduce ? REDUCED : { ...SPRING.move, delay: 0.14 }}
          className="mt-2.5 text-[15px] leading-relaxed text-muted"
        >
          {o.doneBody}
        </motion.p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto flex w-full max-w-[660px] flex-1 flex-col"
    >
      {/* Top step navigation & progress */}
      <nav aria-label={o.step} className="mb-7 sm:mb-9">
        {/* Mobile compact progress */}
        <div className="sm:hidden">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="font-semibold text-foreground tabular-nums">
              {o.stepOf(stepIndex + 1, ONBOARDING_STEPS.length)}
              <span className="ml-1.5 font-medium text-muted">· {o.stepLabels[step]}</span>
            </span>
            <span className="text-muted tabular-nums">{o.duration}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-6 gap-1.5">
            {ONBOARDING_STEPS.map((id, idx) => {
              const active = idx === stepIndex;
              const reached = idx <= maxReached;
              const completed = idx < stepIndex;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!reached || busy}
                  aria-label={`${o.stepLabels[id]} (${idx + 1}/${ONBOARDING_STEPS.length})`}
                  aria-current={active ? "step" : undefined}
                  onClick={() => {
                    if (!reached || active) return;
                    haptic("light");
                    goToStep(id);
                  }}
                  className={cn(
                    "h-1.5 rounded-full transition-colors duration-200",
                    active
                      ? "bg-accent"
                      : completed
                        ? "bg-accent/45"
                        : reached
                          ? "bg-foreground/25"
                          : "bg-surface-strong",
                  )}
                />
              );
            })}
          </div>
        </div>

        {/* Desktop / tablet typographic step bar with hairline progress */}
        <div className="hidden sm:block">
          <div className="mb-3 flex items-center justify-between gap-3 text-[12px] text-muted">
            <span className="font-medium tabular-nums">
              {o.stepOf(stepIndex + 1, ONBOARDING_STEPS.length)}
            </span>
            <span className="tabular-nums">{o.duration}</span>
          </div>

          <div aria-hidden className="mb-3 h-[2px] w-full overflow-hidden rounded-full bg-line">
            <motion.div
              className="h-full w-full origin-left bg-accent"
              initial={false}
              animate={{ scaleX: progress }}
              transition={reduce ? REDUCED : SPRING.move}
            />
          </div>

          <ol className="flex items-center justify-between gap-2 border-b border-line">
            {ONBOARDING_STEPS.map((id, idx) => {
              const active = idx === stepIndex;
              const reached = idx <= maxReached;
              const completed = idx < maxReached && !active;
              return (
                <li key={id} className="min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={!reached || busy}
                    aria-current={active ? "step" : undefined}
                    onClick={() => {
                      if (!reached || active) return;
                      haptic("light");
                      goToStep(id);
                    }}
                    className={cn(
                      "relative flex w-full items-center justify-center gap-1.5 pt-1 pb-3 text-[12px] font-medium whitespace-nowrap transition-colors duration-150",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      active
                        ? "font-semibold text-foreground"
                        : reached
                          ? "text-muted hover:text-foreground"
                          : "cursor-default text-muted/45",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "shrink-0 text-[11px] font-semibold tabular-nums",
                        active || completed ? "text-accent" : "text-muted/60",
                      )}
                    >
                      {completed ? <CheckIcon className="size-3.5 stroke-[2.4]" /> : idx + 1}
                    </span>
                    <span className="truncate">{o.stepLabels[id]}</span>
                    {active && (
                      <motion.span
                        layoutId="business-onboarding-step-line"
                        aria-hidden
                        className="absolute right-0 -bottom-px left-0 h-[2px] rounded-full bg-accent"
                        transition={reduce ? REDUCED : SPRING.snap}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      {/* Active step content */}
      <div className="flex-1 pb-8">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reduce ? REDUCED : SPRING.snap}
          >
            {step === "name" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[30px] leading-[1.06] font-bold tracking-[-0.04em] text-balance text-foreground sm:text-[36px]"
                >
                  {o.nameTitle(firstName)}
                </h1>
                <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-muted">
                  {o.nameBody}
                </p>

                <div className="mt-7">
                  <label htmlFor="biz-name" className="sr-only">
                    {o.name}
                  </label>
                  <div className="relative">
                    <BuildingStorefrontIcon
                      aria-hidden
                      className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
                    />
                    <input
                      ref={nameInputRef}
                      id="biz-name"
                      type="text"
                      autoComplete="organization"
                      enterKeyHint="next"
                      maxLength={80}
                      value={draft.name}
                      onChange={(event) => patch({ name: event.target.value })}
                      placeholder={o.namePlaceholder}
                      className={cn(
                        "h-14 w-full rounded-2xl border bg-surface pr-4 pl-12 text-[17px] font-medium text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-muted/70",
                        "focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15",
                        error ? "border-danger" : "border-line",
                      )}
                    />
                  </div>

                  <div className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                    {slugPreview ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span>{o.slugLabel}:</span>
                        <span className="rounded-md bg-surface-strong px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                          {slugPreview}
                        </span>
                      </span>
                    ) : (
                      <span>{o.nameHint}</span>
                    )}
                    <span className="tabular-nums">{draft.name.length}/80</span>
                  </div>
                </div>
              </section>
            )}

            {step === "category" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
                >
                  {o.categoryTitle(displayBizName)}
                </h1>
                <p className="mt-2.5 max-w-[50ch] text-[15px] leading-relaxed text-muted">
                  {o.categoryBody}
                </p>

                <div
                  role="radiogroup"
                  aria-labelledby="onboarding-step-heading"
                  className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {BUSINESS_CATEGORIES.map((item) => (
                    <CategoryTile
                      key={item.id}
                      label={b.categories[item.id]}
                      icon={CATEGORY_ICONS[item.id]}
                      active={draft.category === item.id}
                      reduce={Boolean(reduce)}
                      onSelect={() => {
                        haptic("selection");
                        patch({ category: item.id });
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {step === "location" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
                >
                  {o.locationTitle(displayBizName)}
                </h1>
                <p className="mt-2.5 max-w-[50ch] text-[15px] leading-relaxed text-muted">
                  {o.locationBody}
                </p>

                {/* Border side cards */}
                <div className="mt-6">
                  <span className="block text-[12px] font-medium text-muted">{o.side}</span>
                  <div
                    role="radiogroup"
                    aria-label={o.side}
                    className="mt-2 grid gap-2.5 sm:grid-cols-3"
                  >
                    {BORDER_SIDES.map((side) => (
                      <BorderSideTile
                        key={side.id}
                        code={SIDE_CODES[side.id]}
                        label={b.sides[side.id].label}
                        detail={b.sides[side.id].detail}
                        icon={side.id === "both" ? GlobeAmericasIcon : AnimatedMapPinIcon}
                        active={draft.borderSide === side.id}
                        reduce={Boolean(reduce)}
                        onSelect={() => {
                          haptic("selection");
                          patch({ borderSide: side.id });
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* City + Corridor surface */}
                <div className="mt-5 space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-6">
                  <div>
                    <label htmlFor="biz-city" className="block text-[12px] font-medium text-muted">
                      {o.city}
                    </label>
                    <input
                      id="biz-city"
                      type="text"
                      autoComplete="address-level2"
                      enterKeyHint="next"
                      maxLength={60}
                      value={draft.city}
                      onChange={(event) => handleCityChange(event.target.value, false)}
                      placeholder={o.cityPlaceholder}
                      className={cn(
                        "mt-1.5 h-12 w-full rounded-2xl border bg-background px-3.5 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted/75",
                        "focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15",
                        error ? "border-danger" : "border-line",
                      )}
                    />
                    <div className="mt-2.5">
                      <span className="sr-only">{o.cityQuickPick}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {CITY_PRESETS_BY_SIDE[draft.borderSide].map((preset) => {
                          const selected =
                            draft.city.trim().toLowerCase() === preset.toLowerCase();
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                haptic("light");
                                handleCityChange(preset, true);
                              }}
                              className={cn(
                                "rounded-full px-3 py-1 text-[12px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97]",
                                selected
                                  ? "bg-foreground text-background"
                                  : "bg-surface-strong/75 text-muted hover:text-foreground",
                              )}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-line pt-5">
                    <label
                      htmlFor="biz-corridor"
                      className="block text-[12px] font-medium text-muted"
                    >
                      {o.corridor}
                    </label>
                    <input
                      id="biz-corridor"
                      type="text"
                      enterKeyHint="next"
                      maxLength={100}
                      value={draft.corridor}
                      onChange={(event) => {
                        setCorridorTouched(true);
                        patch({ corridor: event.target.value });
                      }}
                      placeholder={o.corridorPlaceholder}
                      className="mt-1.5 h-12 w-full rounded-2xl border border-line bg-background px-3.5 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted/75 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15"
                    />
                    <div className="mt-2.5">
                      <span className="sr-only">{o.corridorQuickPick}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {orderedCorridors.map((suggestion) => {
                          const selected = draft.corridor === suggestion;
                          return (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => {
                                haptic("light");
                                setCorridorTouched(true);
                                patch({ corridor: suggestion });
                              }}
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97]",
                                selected
                                  ? "bg-accent/15 text-accent"
                                  : "bg-surface-strong/70 text-muted hover:text-foreground",
                              )}
                            >
                              {suggestion}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {step === "contact" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
                >
                  {o.contactTitle}
                </h1>
                <p className="mt-2.5 max-w-[50ch] text-[15px] leading-relaxed text-muted">
                  {o.contactBody}
                </p>

                <div className="mt-6 space-y-5 rounded-3xl border border-line bg-surface p-5 sm:p-6">
                  <div>
                    <label
                      htmlFor="biz-whatsapp"
                      className="block text-[12px] font-medium text-muted"
                    >
                      {o.whatsapp}
                    </label>
                    <PhoneInput
                      id="biz-whatsapp"
                      value={draft.whatsapp}
                      onChange={(nextValue) => patch({ whatsapp: nextValue })}
                      defaultCountry={defaultPhoneCountry(draft.borderSide, locale)}
                      size="lg"
                      enterKeyHint="next"
                      className="mt-1.5"
                    />
                  </div>

                  <div>
                    <label htmlFor="biz-hours" className="block text-[12px] font-medium text-muted">
                      {o.hours}
                    </label>
                    <div className="relative mt-1.5">
                      <ClockIcon
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                      />
                      <input
                        id="biz-hours"
                        type="text"
                        enterKeyHint="next"
                        maxLength={120}
                        value={draft.hours}
                        onChange={(event) => patch({ hours: event.target.value })}
                        placeholder={o.hoursPlaceholder}
                        className="h-12 w-full rounded-2xl border border-line bg-background pr-3.5 pl-10 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted/75 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15"
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {o.hoursPresets.map((preset) => {
                        const selected = draft.hours === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              haptic("light");
                              patch({ hours: preset });
                            }}
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97]",
                              selected
                                ? "bg-accent/15 text-accent"
                                : "bg-surface-strong/75 text-muted hover:text-foreground",
                            )}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="biz-address"
                      className="block text-[12px] font-medium text-muted"
                    >
                      {o.address}
                    </label>
                    <div className="relative mt-1.5">
                      <MapPinIcon
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                      />
                      <input
                        id="biz-address"
                        type="text"
                        autoComplete="street-address"
                        enterKeyHint="next"
                        maxLength={160}
                        value={draft.address}
                        onChange={(event) => patch({ address: event.target.value })}
                        placeholder={o.addressPlaceholder}
                        className="h-12 w-full rounded-2xl border border-line bg-background pr-3.5 pl-10 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted/75 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {step === "launch" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
                >
                  {o.launchTitle}
                </h1>
                <p className="mt-2.5 max-w-[50ch] text-[15px] leading-relaxed text-muted">
                  {o.launchBody}
                </p>

                {/* 3 intent cards */}
                <div role="radiogroup" aria-label={o.when} className="mt-6 space-y-2.5">
                  {LAUNCH_INTENTS.map((item) => (
                    <IntentTile
                      key={item.id}
                      label={b.intents[item.id].label}
                      detail={b.intents[item.id].detail}
                      icon={INTENT_ICONS[item.id]}
                      active={draft.launchIntent === item.id}
                      reduce={Boolean(reduce)}
                      onSelect={() => {
                        haptic("selection");
                        patch({ launchIntent: item.id });
                      }}
                    />
                  ))}
                </div>

                {/* First offer idea + category-aware starters */}
                <div className="mt-5 rounded-3xl border border-line bg-surface p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="biz-idea" className="text-[13px] font-semibold text-foreground">
                      {o.idea}
                    </label>
                    <span className="text-[11px] font-medium text-muted">{o.optional}</span>
                  </div>

                  <p className="mt-1 text-[12px] text-muted">{o.ideaStarters}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {o.offerIdeas[draft.category].map((starter) => {
                      const selected = draft.firstOfferIdea.trim() === starter;
                      return (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => {
                            haptic("light");
                            patch({ firstOfferIdea: starter });
                          }}
                          className={cn(
                            "rounded-full px-3 py-1.5 text-left text-[12px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
                            selected
                              ? "bg-accent/15 text-accent"
                              : "bg-surface-strong/75 text-muted hover:text-foreground",
                          )}
                        >
                          {starter}
                        </button>
                      );
                    })}
                  </div>

                  <textarea
                    id="biz-idea"
                    rows={2}
                    maxLength={300}
                    value={draft.firstOfferIdea}
                    onChange={(event) => patch({ firstOfferIdea: event.target.value })}
                    placeholder={o.ideaPlaceholder}
                    className="mt-3 w-full rounded-2xl border border-line bg-background px-3.5 py-2.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted/75 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15"
                  />

                  {/* Quiet optional partner rep disclosure */}
                  <div className="mt-4 border-t border-line pt-4">
                    {showRepField ? (
                      <div>
                        <label
                          htmlFor="biz-rep"
                          className="block text-[12px] font-medium text-muted"
                        >
                          {o.rep}
                        </label>
                        <input
                          id="biz-rep"
                          type="text"
                          enterKeyHint="next"
                          maxLength={60}
                          value={draft.partnerRep}
                          onChange={(event) => patch({ partnerRep: event.target.value })}
                          placeholder={o.repPlaceholder}
                          className="mt-1.5 h-11 w-full rounded-2xl border border-line bg-background px-3.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted/75 focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          haptic("light");
                          setRepExpanded(true);
                        }}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
                      >
                        <span>+ {o.repToggle}</span>
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}

            {step === "review" && (
              <section aria-labelledby="onboarding-step-heading">
                <h1
                  id="onboarding-step-heading"
                  className="text-[28px] leading-[1.08] font-bold tracking-[-0.038em] text-balance text-foreground sm:text-[34px]"
                >
                  {o.reviewTitle}
                </h1>
                <p className="mt-2.5 max-w-[50ch] text-[15px] leading-relaxed text-muted">
                  {o.reviewBody}
                </p>

                {/* Live Rider App Preview */}
                <div className="mt-6 rounded-[28px] border border-line bg-surface/85 p-4 sm:p-5">
                  <p className="mb-3 text-[12px] font-medium text-muted">{o.reviewPreviewLabel}</p>
                  <CouponPreviewCard
                    businessName={displayBizName}
                    city={draft.city.trim() || o.cityPlaceholder}
                    offerValue={o.previewBadges[draft.category]}
                    title={previewTitle}
                    description={draft.address.trim() || draft.corridor.trim() || undefined}
                    code={previewCode}
                    terms={b.signIn.sampleTerms}
                    locale={locale}
                  />
                </div>

                {/* Editable summary list */}
                <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-surface">
                  <div className="border-b border-line px-5 py-3.5">
                    <p className="text-[12px] font-semibold tracking-[-0.01em] text-muted">
                      {o.reviewSummaryTitle}
                    </p>
                  </div>

                  <dl className="divide-y divide-line">
                    <ReviewRow
                      label={o.reviewBusiness}
                      primary={draft.name.trim()}
                      secondary={b.categories[draft.category]}
                      editLabel={o.edit}
                      reduce={Boolean(reduce)}
                      onEdit={() => {
                        haptic("light");
                        goToStep("name", { fromReviewEdit: true });
                      }}
                    />
                    <ReviewRow
                      label={o.reviewLocation}
                      primary={`${draft.city.trim()} · ${b.sides[draft.borderSide].label}`}
                      secondary={draft.corridor.trim() || corridorForCity(draft.city) || undefined}
                      editLabel={o.edit}
                      reduce={Boolean(reduce)}
                      onEdit={() => {
                        haptic("light");
                        goToStep("location", { fromReviewEdit: true });
                      }}
                    />
                    <ReviewRow
                      label={o.reviewContact}
                      primary={
                        [draft.whatsapp.trim(), draft.hours.trim()].filter(Boolean).join(" · ") ||
                        o.notAdded
                      }
                      secondary={draft.address.trim() || undefined}
                      mutedPrimary={!draft.whatsapp.trim() && !draft.hours.trim()}
                      editLabel={o.edit}
                      reduce={Boolean(reduce)}
                      onEdit={() => {
                        haptic("light");
                        goToStep("contact", { fromReviewEdit: true });
                      }}
                    />
                    <ReviewRow
                      label={o.reviewLaunch}
                      primary={b.intents[draft.launchIntent].label}
                      secondary={
                        [
                          draft.firstOfferIdea.trim(),
                          draft.partnerRep.trim() ? `${o.rep}: ${draft.partnerRep.trim()}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ") || undefined
                      }
                      editLabel={o.edit}
                      reduce={Boolean(reduce)}
                      onEdit={() => {
                        haptic("light");
                        goToStep("launch", { fromReviewEdit: true });
                      }}
                    />
                  </dl>
                </div>

                <p className="mt-4 text-[12px] leading-relaxed text-muted">{o.footnote}</p>
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Inline error message */}
        <div aria-live="polite" className="mt-4">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-[13px] font-medium text-danger"
            >
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Sticky bottom action dock inside the workspace */}
      <div
        className={cn(
          "sticky bottom-0 z-20 -mx-4 mt-auto border-t border-line/80 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0",
          "bg-background/88 backdrop-blur-xl backdrop-saturate-180",
          "[@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            {stepIndex > 0 && (
              <button
                type="button"
                disabled={busy}
                onMouseEnter={() => !reduce && backIconRef.current?.startAnimation()}
                onMouseLeave={() => backIconRef.current?.stopAnimation()}
                onClick={goBack}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[14px] font-medium text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-surface-strong/60 active:scale-[0.97] disabled:opacity-50"
              >
                <ArrowLeftIcon
                  ref={backIconRef}
                  size={16}
                  className="flex shrink-0 items-center"
                  aria-hidden
                />
                <span>{o.back}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step === "contact" && !returnToReview && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  haptic("light");
                  goToStep("launch");
                }}
                className="inline-flex h-11 items-center rounded-full px-3.5 text-[14px] font-medium text-muted transition-colors hover:text-foreground active:opacity-70 disabled:opacity-50"
              >
                {o.skip}
              </button>
            )}

            <button
              type="submit"
              disabled={busy || (!canAdvance && step === "review")}
              aria-busy={busy}
              onMouseEnter={() => !reduce && nextIconRef.current?.startAnimation()}
              onMouseLeave={() => nextIconRef.current?.stopAnimation()}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-[14px] font-semibold transition-[opacity,transform,background-color] duration-150 ease-out active:scale-[0.97] disabled:opacity-50",
                canAdvance
                  ? "bg-accent text-accent-ink hover:opacity-92"
                  : "bg-foreground/15 text-muted hover:bg-foreground/20",
              )}
            >
              {busy ? <Spinner reduce={Boolean(reduce)} /> : null}
              <span>{primaryLabel}</span>
              {!busy && step !== "review" && (
                <ArrowRightIcon
                  ref={nextIconRef}
                  size={16}
                  className="flex shrink-0 items-center"
                  aria-hidden
                />
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function CategoryTile({
  label,
  icon: Icon,
  active,
  reduce,
  onSelect,
}: {
  label: string;
  icon: AnimatedIconComponent;
  active: boolean;
  reduce: boolean;
  onSelect: () => void;
}) {
  const iconRef = useRef<AnimatedIconHandle>(null);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onMouseEnter={() => !reduce && iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
      onClick={() => {
        if (!reduce) iconRef.current?.startAnimation();
        onSelect();
      }}
      className={cn(
        "group relative flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.985]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active
          ? "border-accent bg-accent/[0.07] ring-1 ring-accent/25"
          : "border-line bg-surface hover:border-foreground/20",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-150",
          active
            ? "bg-accent text-accent-ink"
            : "bg-surface-strong/80 text-muted group-hover:text-foreground",
        )}
      >
        <Icon ref={iconRef} size={20} className="flex items-center justify-center" aria-hidden />
      </span>

      <span className="min-w-0 flex-1 text-[14px] font-semibold tracking-[-0.015em] text-foreground">
        {label}
      </span>

      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-150",
          active ? "border-accent bg-accent text-accent-ink" : "border-line bg-background",
        )}
      >
        {active && <CheckIcon className="size-3 stroke-[2.8]" />}
      </span>
    </button>
  );
}

function BorderSideTile({
  code,
  label,
  detail,
  icon: Icon,
  active,
  reduce,
  onSelect,
}: {
  code: string;
  label: string;
  detail: string;
  icon: AnimatedIconComponent;
  active: boolean;
  reduce: boolean;
  onSelect: () => void;
}) {
  const iconRef = useRef<AnimatedIconHandle>(null);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onMouseEnter={() => !reduce && iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
      onClick={() => {
        if (!reduce) iconRef.current?.startAnimation();
        onSelect();
      }}
      className={cn(
        "relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.985]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active
          ? "border-accent bg-accent/[0.07] ring-1 ring-accent/25"
          : "border-line bg-surface hover:border-foreground/20",
      )}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.04em]",
            active ? "text-accent" : "text-muted",
          )}
        >
          <Icon ref={iconRef} size={14} className="flex items-center justify-center" aria-hidden />
          {code}
        </span>
        {active && <CheckIcon className="size-4 stroke-[2.5] text-accent" aria-hidden />}
      </div>
      <p className="mt-2.5 text-[14px] font-semibold text-foreground">{label}</p>
      <p className="mt-0.5 text-[12px] leading-snug text-muted">{detail}</p>
    </button>
  );
}

function IntentTile({
  label,
  detail,
  icon: Icon,
  active,
  reduce,
  onSelect,
}: {
  label: string;
  detail: string;
  icon: AnimatedIconComponent;
  active: boolean;
  reduce: boolean;
  onSelect: () => void;
}) {
  const iconRef = useRef<AnimatedIconHandle>(null);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onMouseEnter={() => !reduce && iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
      onClick={() => {
        if (!reduce) iconRef.current?.startAnimation();
        onSelect();
      }}
      className={cn(
        "group flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-[border-color,background-color,transform] duration-150 ease-out active:scale-[0.985]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active
          ? "border-accent bg-accent/[0.07] ring-1 ring-accent/25"
          : "border-line bg-surface hover:border-foreground/20",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-150",
          active
            ? "bg-accent text-accent-ink"
            : "bg-surface-strong/80 text-muted group-hover:text-foreground",
        )}
      >
        <Icon ref={iconRef} size={20} className="flex items-center justify-center" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold tracking-[-0.015em] text-foreground">
          {label}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted">{detail}</span>
      </span>

      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-150",
          active ? "border-accent bg-accent text-accent-ink" : "border-line bg-background",
        )}
      >
        {active && <CheckIcon className="size-3 stroke-[2.8]" />}
      </span>
    </button>
  );
}

function ReviewRow({
  label,
  primary,
  secondary,
  mutedPrimary,
  editLabel,
  reduce,
  onEdit,
}: {
  label: string;
  primary: string;
  secondary?: string;
  mutedPrimary?: boolean;
  editLabel: string;
  reduce: boolean;
  onEdit: () => void;
}) {
  const editIconRef = useRef<PencilSquareIconHandle>(null);

  return (
    <div className="flex items-start justify-between gap-4 px-5 py-4">
      <div className="min-w-0 flex-1">
        <dt className="text-[12px] font-medium text-muted">{label}</dt>
        <dd
          className={cn(
            "mt-0.5 text-[14px] font-semibold break-words",
            mutedPrimary ? "font-normal text-muted" : "text-foreground",
          )}
        >
          {primary}
        </dd>
        {secondary && (
          <p className="mt-0.5 text-[13px] leading-snug break-words text-muted">{secondary}</p>
        )}
      </div>
      <button
        type="button"
        onMouseEnter={() => !reduce && editIconRef.current?.startAnimation()}
        onMouseLeave={() => editIconRef.current?.stopAnimation()}
        onClick={onEdit}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line bg-background px-3 text-[12px] font-medium text-muted transition-colors hover:text-foreground active:scale-[0.97]"
      >
        <PencilSquareIcon
          ref={editIconRef}
          size={14}
          className="flex shrink-0 items-center"
          aria-hidden
        />
        <span>{editLabel}</span>
      </button>
    </div>
  );
}

function Spinner({ reduce }: { reduce: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-4 shrink-0", reduce ? "animate-pulse" : "animate-spin")}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </svg>
  );
}

function DrawnCheck({ draw }: { draw: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className="size-7 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {draw ? (
        <motion.path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1], delay: 0.16 }}
        />
      ) : (
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
      )}
    </svg>
  );
}
