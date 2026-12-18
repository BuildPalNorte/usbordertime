"use client";

import { SignOutButton } from "@/components/admin/sign-out-button";
import { REDUCED, SPRING } from "@/components/wallet/motion";
import { LanguageSwitch } from "@/components/wallet/language-switch";
import { ThemeSwitch } from "@/components/wallet/theme-switch";
import {
  effectiveCouponState,
  type BusinessCoupon,
  type BusinessPartner,
  type CouponRedemption,
} from "@/lib/business";
import { ONBOARDING_STEPS, businessOnboardingStore } from "@/lib/business-onboarding";
import {
  businessSectionFromPath,
  businessSectionPath,
  businessStaffPath,
  type BusinessSection,
} from "@/lib/business-routes";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowTopRightOnSquareIcon } from "@heroicons-animated/react/arrow-top-right-on-square";
import { Bars3Icon, type Bars3IconHandle } from "@heroicons-animated/react/bars-3";
import { BuildingStorefrontIcon } from "@heroicons-animated/react/building-storefront";
import { PlusIcon, type PlusIconHandle } from "@heroicons-animated/react/plus";
import { QrCodeIcon } from "@heroicons-animated/react/qr-code";
import { Squares2X2Icon } from "@heroicons-animated/react/squares-2x2";
import { TicketIcon } from "@heroicons-animated/react/ticket";
import { Button, Drawer, Separator, useOverlayState } from "@heroui/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { usePublicHref } from "./use-public-href";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type RefAttributes,
  type SetStateAction,
} from "react";
import { BusinessOnboarding } from "./business-onboarding";
import { CouponsPanel } from "./coupons-panel";
import { OverviewPanel } from "./overview-panel";
import { ProfilePanel } from "./profile-panel";
import { ValidatePanel } from "./validate-panel";
import { useBusinessCopy } from "./use-business-copy";

const NAV = { scroll: false } as const;

function plainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented
  );
}

type AnimatedIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type IconComponent = ForwardRefExoticComponent<
  HTMLAttributes<HTMLDivElement> & { size?: number } & RefAttributes<AnimatedIconHandle>
>;

type NavItem = {
  id: BusinessSection;
  label: string;
  subtitle: string;
  group: "workspace" | "business";
  icon: IconComponent;
};

export const BUSINESS_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    subtitle: "",
    group: "workspace",
    icon: Squares2X2Icon,
  },
  {
    id: "coupons",
    label: "Coupons",
    subtitle: "",
    group: "workspace",
    icon: TicketIcon,
  },
  {
    id: "validate",
    label: "Validate",
    subtitle: "",
    group: "workspace",
    icon: QrCodeIcon,
  },
  {
    id: "profile",
    label: "Profile",
    subtitle: "",
    group: "business",
    icon: BuildingStorefrontIcon,
  },
] as const;

type BusinessPortalContextValue = {
  tab: BusinessSection;
  subdomain: boolean;
  now: number;
  business: BusinessPartner;
  setBusiness: Dispatch<SetStateAction<BusinessPartner>>;
  coupons: BusinessCoupon[];
  setCoupons: Dispatch<SetStateAction<BusinessCoupon[]>>;
  redemptions: CouponRedemption[];
  setRedemptions: Dispatch<SetStateAction<CouponRedemption[]>>;
  openTab: (next: BusinessSection) => void;
  openCreateCoupon: () => void;
  composerOpenToken: number;
};

const BusinessPortalContext = createContext<BusinessPortalContextValue | null>(null);

export function useBusinessPortal(): BusinessPortalContextValue {
  const ctx = useContext(BusinessPortalContext);
  if (!ctx) throw new Error("useBusinessPortal must be used within BusinessShell");
  return ctx;
}

export function BusinessShell({
  viewer,
  subdomain,
  host,
  initialBusiness,
  initialCoupons,
  initialRedemptions,
  now,
  children,
}: {
  viewer: { id: string; name: string; email: string };
  subdomain: boolean;
  host: string;
  initialBusiness: BusinessPartner | null;
  initialCoupons: BusinessCoupon[];
  initialRedemptions: CouponRedemption[];
  now: number;
  children?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { b } = useBusinessCopy();
  const tab = businessSectionFromPath(pathname) ?? "overview";
  const [business, setBusiness] = useState<BusinessPartner | null>(initialBusiness);
  const [coupons, setCoupons] = useState<BusinessCoupon[]>(initialCoupons);
  const [redemptions, setRedemptions] = useState<CouponRedemption[]>(initialRedemptions);
  const [composerOpenToken, setComposerOpenToken] = useState(0);
  const menuIconRef = useRef<Bars3IconHandle>(null);
  const plusIconRef = useRef<PlusIconHandle>(null);
  const reduce = useReducedMotion();

  const onboardingState = useSyncExternalStore(
    businessOnboardingStore.subscribe,
    () => businessOnboardingStore.getSnapshot(viewer.id),
    businessOnboardingStore.getServerSnapshot,
  );
  const isOnboarding = business === null;
  const onboardingStepIndex = ONBOARDING_STEPS.indexOf(onboardingState.step);
  const onboardingProgress = (onboardingStepIndex + 1) / ONBOARDING_STEPS.length;

  const setReadyBusiness = useCallback<Dispatch<SetStateAction<BusinessPartner>>>(
    (action) => {
      setBusiness((current) => {
        if (!current) return current;
        return typeof action === "function" ? action(current) : action;
      });
    },
    [],
  );

  const drawerState = useOverlayState({
    onOpenChange: (open) => {
      haptic(open ? "selection" : "light");
      if (!reduce) menuIconRef.current?.startAnimation();
    },
  });

  const scrollTop = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }
  }, [reduce]);

  const handleOnboardingComplete = useCallback(
    (created: BusinessPartner) => {
      setBusiness(created);
      if (tab !== "overview") {
        router.replace(businessSectionPath("overview", subdomain), NAV);
      }
      scrollTop();
      router.refresh();
    },
    [router, scrollTop, subdomain, tab],
  );

  const openTab = useCallback(
    (next: BusinessSection) => {
      if (isOnboarding || next === tab) return;
      haptic("selection");
      router.push(businessSectionPath(next, subdomain), NAV);
      scrollTop();
    },
    [isOnboarding, router, scrollTop, subdomain, tab],
  );

  const openCreateCoupon = useCallback(() => {
    if (isOnboarding) return;
    haptic("selection");
    setComposerOpenToken((n) => n + 1);
    if (tab !== "coupons") {
      router.push(businessSectionPath("coupons", subdomain), NAV);
    }
    scrollTop();
  }, [isOnboarding, router, scrollTop, subdomain, tab]);

  useEffect(() => {
    if (isOnboarding) return;
    for (const item of BUSINESS_NAV_ITEMS) {
      router.prefetch(businessSectionPath(item.id, subdomain));
    }
  }, [isOnboarding, router, subdomain]);

  const activeCouponCount = useMemo(
    () => coupons.filter((coupon) => effectiveCouponState(coupon, now) === "active").length,
    [coupons, now],
  );

  const cardTitle = business
    ? business.name
    : onboardingState.draft.name.trim() || b.onboarding.sidebarFallback;
  const cardSubtitle = business
    ? `${b.status[business.status].label} · ${business.city}`
    : b.onboarding.sidebarSetup(onboardingStepIndex + 1, ONBOARDING_STEPS.length);
  const navItems = useMemo(
    () =>
      BUSINESS_NAV_ITEMS.map((item) => ({
        ...item,
        label: b.sections[item.id].label,
        subtitle: b.sections[item.id].subtitle,
      })),
    [b],
  );
  const statusDotClass = !business
    ? "bg-accent"
    : business.status === "live"
      ? "bg-emerald-500"
      : business.status === "paused"
        ? "bg-danger"
        : "bg-amber-500";

  const activeTab: BusinessSection = isOnboarding ? "overview" : tab;
  const activeMeta = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const workspaceNav = navItems.filter((item) => item.group === "workspace");
  const businessNav = navItems.filter((item) => item.group === "business");

  const badgeFor = (id: BusinessSection): { label: string; tone: "neutral" | "accent" | "danger" } | null => {
    if (isOnboarding) return null;
    if (id === "coupons") {
      if (activeCouponCount > 0) return { label: b.activeCount(activeCouponCount), tone: "accent" };
      if (coupons.length > 0) return { label: String(coupons.length), tone: "neutral" };
    }
    if (id === "validate" && redemptions.length > 0) {
      return { label: String(redemptions.length), tone: "neutral" };
    }
    return null;
  };

  const ctxValue = useMemo<BusinessPortalContextValue | null>(
    () =>
      business
        ? {
            tab,
            subdomain,
            now,
            business,
            setBusiness: setReadyBusiness,
            coupons,
            setCoupons,
            redemptions,
            setRedemptions,
            openTab,
            openCreateCoupon,
            composerOpenToken,
          }
        : null,
    [
      business,
      composerOpenToken,
      coupons,
      now,
      openCreateCoupon,
      openTab,
      redemptions,
      setReadyBusiness,
      subdomain,
      tab,
    ],
  );

  const staffHref = business
    ? `${businessStaffPath(subdomain)}?b=${encodeURIComponent(business.slug)}`
    : businessStaffPath(subdomain);
  const riderHref = usePublicHref("/", host);

  const shellContent = (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-background text-foreground lg:flex">
      {/* Desktop Translucent Sidebar */}
      <aside
        aria-label={b.metaBrand}
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line",
          "bg-surface/78 backdrop-blur-xl backdrop-saturate-150",
          "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
        )}
      >
        {/* Brand & Partner Status Card */}
        <div className="px-4 pt-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <Link
              href={businessSectionPath("overview", subdomain)}
              aria-label={b.metaBrand}
              className="inline-flex items-center rounded-xl px-1.5 py-1 transition-opacity hover:opacity-80 active:opacity-70"
            >
              <Image
                src="/usbt-logo.png"
                alt="US Border Time"
                width={303}
                height={128}
                priority
                className="brand-logo h-6 w-auto"
              />
            </Link>
            <span className="border-l border-line pl-2.5 text-[12px] font-medium tracking-[-0.01em] text-muted">
              {b.brand}
            </span>
          </div>

          <div className="mt-3.5 rounded-2xl border border-line bg-background/80 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-2 text-[12px] font-medium text-foreground">
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", statusDotClass)} />
                <span className="truncate">{cardTitle}</span>
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-muted tabular-nums">{cardSubtitle}</p>
            {isOnboarding && (
              <div
                aria-hidden
                className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-strong"
              >
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-accent"
                  initial={false}
                  animate={{ scaleX: onboardingProgress }}
                  transition={reduce ? REDUCED : SPRING.move}
                />
              </div>
            )}
          </div>
        </div>

        {/* Primary Navigation */}
        <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-2">
          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-medium text-muted">{b.nav.workspace}</p>
            <ul className="space-y-0.5">
              {workspaceNav.map((item) => (
                <SidebarNavItem
                  key={item.id}
                  item={item}
                  href={businessSectionPath(item.id, subdomain)}
                  active={activeTab === item.id}
                  disabled={isOnboarding && item.id !== "overview"}
                  badge={badgeFor(item.id)}
                  reduce={Boolean(reduce)}
                  onSelect={() => {
                    haptic("selection");
                    scrollTop();
                  }}
                />
              ))}
            </ul>
          </div>

          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-medium text-muted">{b.nav.account}</p>
            <ul className="space-y-0.5">
              {businessNav.map((item) => (
                <SidebarNavItem
                  key={item.id}
                  item={item}
                  href={businessSectionPath(item.id, subdomain)}
                  active={activeTab === item.id}
                  disabled={isOnboarding}
                  badge={badgeFor(item.id)}
                  reduce={Boolean(reduce)}
                  onSelect={() => {
                    haptic("selection");
                    scrollTop();
                  }}
                />
              ))}
              <li>
                {isOnboarding ? (
                  <span
                    aria-disabled="true"
                    className="flex h-10 w-full cursor-not-allowed items-center justify-between gap-2 rounded-2xl px-3 text-[13px] font-medium text-muted/45"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      <ArrowTopRightOnSquareIcon
                        size={16}
                        className="flex shrink-0 items-center text-muted/45"
                        aria-hidden
                      />
                      <span className="truncate">{b.staffCounterMode}</span>
                    </span>
                  </span>
                ) : (
                  <Link
                    href={staffHref}
                    className="flex h-10 w-full items-center justify-between gap-2 rounded-2xl px-3 text-[13px] font-medium text-muted transition-colors hover:bg-surface-strong/45 hover:text-foreground"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      <ArrowTopRightOnSquareIcon
                        size={16}
                        className="flex shrink-0 items-center text-muted"
                        aria-hidden
                      />
                      <span className="truncate">{b.staffCounterMode}</span>
                    </span>
                  </Link>
                )}
              </li>
            </ul>
            {isOnboarding && (
              <p className="mt-3 px-2.5 text-[11px] leading-relaxed text-muted">
                {b.onboarding.unlockHint}
              </p>
            )}
          </div>
        </nav>

        {/* Footer Controls */}
        <div className="border-t border-line p-3">
          <div className="flex items-center justify-between gap-2 px-1.5 pb-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-foreground">{viewer.name}</p>
              <p className="truncate text-[11px] text-muted">{viewer.email}</p>
            </div>
            <LanguageSwitch className="size-9 border border-line bg-background px-2 text-[12px]" />
            <ThemeSwitch className="size-9 border border-line bg-background" />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line px-1.5 pt-2">
            <a
              href={riderHref}
              className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
            >
              {b.riderApp}
              <ArrowTopRightOnSquareIcon size={13} className="flex shrink-0 items-center" aria-hidden />
            </a>
            <SignOutButton label={b.signOut} busyLabel={b.signingOut} />
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & Tablet Sticky Header + Drawer */}
        <div
          className={cn(
            "sticky top-0 z-30 border-b border-line/70 pt-[env(safe-area-inset-top)] lg:hidden",
            "bg-background/82 backdrop-blur-xl backdrop-saturate-150",
            "[@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
          )}
        >
          <header className="flex h-14 items-center justify-between gap-2 px-4 sm:px-6">
            <Drawer state={drawerState}>
              <Button
                isIconOnly
                variant="ghost"
                aria-label={b.openNavigation}
                onHoverStart={() => !reduce && menuIconRef.current?.startAnimation()}
                onHoverEnd={() => menuIconRef.current?.stopAnimation()}
                className="-ml-1.5 size-10 rounded-full text-foreground"
              >
                <Bars3Icon
                  ref={menuIconRef}
                  size={20}
                  className="flex shrink-0 items-center justify-center [&>svg]:m-0 [&>svg]:size-5"
                  aria-hidden
                />
              </Button>

              <Drawer.Backdrop variant="opaque" className="admin-drawer-backdrop">
                <Drawer.Content
                  placement="left"
                  className="admin-drawer-content p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]"
                >
                  <Drawer.Dialog
                    aria-label={b.metaBrand}
                    className={cn(
                      "admin-drawer-dialog h-full w-[min(86vw,20rem)] max-w-[20rem] overflow-hidden rounded-[28px] border border-line p-0 text-foreground",
                      "bg-surface/88 backdrop-blur-2xl backdrop-saturate-180",
                      "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
                    )}
                  >
                    <Drawer.Header className="gap-3.5 border-b border-line px-4 pt-4 pb-4">
                      <Drawer.Heading className="sr-only">{b.metaBrand}</Drawer.Heading>
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2">
                          <Image
                            src="/usbt-logo.png"
                            alt="US Border Time"
                            width={303}
                            height={128}
                            priority
                            className="brand-logo h-6 w-auto"
                          />
                          <span className="border-l border-line pl-2.5 text-[12px] font-medium tracking-[-0.01em] text-muted">
                            {b.brand}
                          </span>
                        </div>
                        <Drawer.CloseTrigger className="static shrink-0" />
                      </div>

                      <div className="rounded-2xl border border-line bg-background/80 px-3 py-2.5">
                        <span className="inline-flex max-w-full items-center gap-2 text-[12px] font-medium text-foreground">
                          <span aria-hidden className={cn("size-2 shrink-0 rounded-full", statusDotClass)} />
                          <span className="truncate">{cardTitle}</span>
                        </span>
                        <p className="mt-1 truncate text-[11px] text-muted tabular-nums">
                          {cardSubtitle}
                        </p>
                        {isOnboarding && (
                          <div
                            aria-hidden
                            className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-strong"
                          >
                            <motion.div
                              className="h-full w-full origin-left rounded-full bg-accent"
                              initial={false}
                              animate={{ scaleX: onboardingProgress }}
                              transition={reduce ? REDUCED : SPRING.move}
                            />
                          </div>
                        )}
                      </div>
                    </Drawer.Header>

                    <Drawer.Body className="m-0 px-3 py-4 text-foreground">
                      <nav aria-label={b.metaBrand} className="space-y-5">
                        <div>
                          <p className="px-3 pb-1.5 text-[11px] font-medium text-muted">
                            {b.nav.workspace}
                          </p>
                          <ul className="space-y-1">
                            {workspaceNav.map((item) => (
                              <DrawerNavItem
                                key={item.id}
                                item={item}
                                href={businessSectionPath(item.id, subdomain)}
                                active={activeTab === item.id}
                                disabled={isOnboarding && item.id !== "overview"}
                                badge={badgeFor(item.id)}
                                reduce={Boolean(reduce)}
                                onSelect={() => {
                                  haptic("selection");
                                  drawerState.close();
                                  scrollTop();
                                }}
                              />
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="px-3 pb-1.5 text-[11px] font-medium text-muted">
                            {b.nav.account}
                          </p>
                          <ul className="space-y-1">
                            {businessNav.map((item) => (
                              <DrawerNavItem
                                key={item.id}
                                item={item}
                                href={businessSectionPath(item.id, subdomain)}
                                active={activeTab === item.id}
                                disabled={isOnboarding}
                                badge={badgeFor(item.id)}
                                reduce={Boolean(reduce)}
                                onSelect={() => {
                                  haptic("selection");
                                  drawerState.close();
                                  scrollTop();
                                }}
                              />
                            ))}
                            <li>
                              {isOnboarding ? (
                                <span
                                  aria-disabled="true"
                                  className="flex h-11 w-full cursor-not-allowed items-center gap-2.5 rounded-2xl px-3 text-[14px] font-medium text-muted/45"
                                >
                                  <ArrowTopRightOnSquareIcon
                                    size={18}
                                    className="flex shrink-0 items-center"
                                    aria-hidden
                                  />
                                  <span>{b.staffCounterMode}</span>
                                </span>
                              ) : (
                                <Link
                                  href={staffHref}
                                  onClick={() => drawerState.close()}
                                  className="flex h-11 w-full items-center gap-2.5 rounded-2xl px-3 text-[14px] font-medium text-muted hover:bg-surface-strong/50 hover:text-foreground"
                                >
                                  <ArrowTopRightOnSquareIcon
                                    size={18}
                                    className="flex shrink-0 items-center"
                                    aria-hidden
                                  />
                                  <span>{b.staffCounterMode}</span>
                                </Link>
                              )}
                            </li>
                          </ul>
                          {isOnboarding && (
                            <p className="mt-3 px-3 text-[11px] leading-relaxed text-muted">
                              {b.onboarding.unlockHint}
                            </p>
                          )}
                        </div>
                      </nav>
                    </Drawer.Body>

                    <Drawer.Footer className="flex-col items-stretch gap-3 border-t border-line px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {viewer.name}
                          </p>
                          <p className="truncate text-[11px] text-muted">{viewer.email}</p>
                        </div>
                        <LanguageSwitch className="size-9 border border-line bg-background px-2 text-[12px]" />
                        <ThemeSwitch className="size-9 border border-line bg-background" />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={riderHref}
                          className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-muted hover:text-foreground"
                        >
                          {b.riderApp}
                          <ArrowTopRightOnSquareIcon
                            size={13}
                            className="flex shrink-0 items-center"
                            aria-hidden
                          />
                        </a>
                        <SignOutButton label={b.signOut} busyLabel={b.signingOut} />
                      </div>
                    </Drawer.Footer>
                  </Drawer.Dialog>
                </Drawer.Content>
              </Drawer.Backdrop>
            </Drawer>

            <Link
              href={businessSectionPath("overview", subdomain)}
              className="flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <span aria-hidden className={cn("size-2 rounded-full", statusDotClass)} />
              <Image
                src="/usbt-logo.png"
                alt="US Border Time"
                width={303}
                height={128}
                priority
                className="brand-logo h-5 w-auto"
              />
              <span className="border-l border-line pl-2 text-[12px] font-medium tracking-[-0.01em] text-muted">
                {b.brand}
              </span>
            </Link>

            <div className="flex items-center gap-1">
              <LanguageSwitch className="size-9 px-2 text-[12px]" />
              <ThemeSwitch className="size-9" />
            </div>
          </header>
        </div>

        {/* Workspace Content */}
        <div
          className={cn(
            "mx-auto flex w-full min-w-0 max-w-[1160px] flex-1 flex-col px-4 pt-5 sm:px-6 lg:px-10 lg:pt-8",
            !isOnboarding && "pb-[max(3rem,env(safe-area-inset-bottom))]",
          )}
        >
          {isOnboarding ? (
            <BusinessOnboarding viewer={viewer} onComplete={handleOnboardingComplete} />
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-line pb-6">
                <div className="min-w-0">
                  <h1 className="text-[28px] leading-[1.08] font-bold tracking-[-0.035em] text-foreground sm:text-[32px]">
                    {activeMeta.label}
                  </h1>
                  <p className="mt-1.5 max-w-[60ch] text-[14px] leading-snug text-muted">
                    {activeMeta.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {tab !== "validate" && (
                    <Link
                      href={businessSectionPath("validate", subdomain)}
                      scroll={false}
                      onClick={(event) => {
                        if (!plainClick(event)) return;
                        haptic("selection");
                        scrollTop();
                      }}
                      className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-surface-strong/60"
                    >
                      <QrCodeIcon
                        size={15}
                        className="flex shrink-0 items-center text-accent"
                        aria-hidden
                      />
                      <span>{b.validateCode}</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onMouseEnter={() => !reduce && plusIconRef.current?.startAnimation()}
                    onMouseLeave={() => plusIconRef.current?.stopAnimation()}
                    onClick={openCreateCoupon}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-semibold whitespace-nowrap text-background transition-transform duration-100 ease-out active:scale-[0.97]"
                  >
                    <PlusIcon ref={plusIconRef} size={15} className="flex shrink-0 items-center" aria-hidden />
                    <span>{b.newCoupon}</span>
                  </button>
                </div>
              </div>

              <div className="mt-6 min-w-0 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={tab}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={reduce ? REDUCED : SPRING.snap}
                    className="min-w-0"
                  >
                    {tab === "overview" && <OverviewPanel />}
                    {tab === "coupons" && <CouponsPanel key={`coupons-${composerOpenToken}`} />}
                    {tab === "validate" && <ValidatePanel />}
                    {tab === "profile" && <ProfilePanel />}
                  </motion.div>
                </AnimatePresence>
                {children}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return ctxValue ? (
    <BusinessPortalContext.Provider value={ctxValue}>{shellContent}</BusinessPortalContext.Provider>
  ) : (
    shellContent
  );
}

function SidebarNavItem({
  item,
  href,
  active,
  disabled,
  badge,
  reduce,
  onSelect,
}: {
  item: NavItem;
  href: string;
  active: boolean;
  disabled?: boolean;
  badge: { label: string; tone: "neutral" | "accent" | "danger" } | null;
  reduce: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const iconRef = useRef<AnimatedIconHandle>(null);

  if (disabled) {
    return (
      <li>
        <span
          aria-disabled="true"
          className="relative flex h-10 w-full cursor-not-allowed items-center justify-between gap-2 rounded-2xl px-3 text-[14px] font-medium text-muted/45"
        >
          <span className="relative flex min-w-0 items-center gap-2.5">
            <Icon
              size={18}
              className="flex shrink-0 items-center justify-center text-muted/45"
              aria-hidden
            />
            <span className="truncate">{item.label}</span>
          </span>
        </span>
      </li>
    );
  }

  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "page" : undefined}
        onMouseEnter={() => !reduce && iconRef.current?.startAnimation()}
        onMouseLeave={() => iconRef.current?.stopAnimation()}
        onClick={(event) => {
          if (!plainClick(event)) return;
          if (!reduce) iconRef.current?.startAnimation();
          onSelect();
        }}
        className={cn(
          "relative flex h-10 w-full items-center justify-between gap-2 rounded-2xl px-3 text-[14px] font-medium transition-transform duration-100 ease-out active:scale-[0.98]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          active ? "text-foreground" : "text-muted hover:bg-surface-strong/45 hover:text-foreground",
        )}
      >
        {active && (
          <motion.span
            layoutId="business-sidebar-pill"
            aria-hidden
            className="absolute inset-0 rounded-2xl border border-line bg-background shadow-xs"
            transition={reduce ? REDUCED : SPRING.snap}
          />
        )}
        <span className="relative flex min-w-0 items-center gap-2.5">
          <Icon
            ref={iconRef}
            size={18}
            className={cn("flex shrink-0 items-center justify-center", active ? "text-accent" : "text-muted")}
            aria-hidden
          />
          <span className="truncate">{item.label}</span>
        </span>
        {badge && (
          <span
            className={cn(
              "relative shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums",
              badge.tone === "danger"
                ? "bg-danger/12 text-danger"
                : badge.tone === "accent"
                  ? "bg-accent/14 text-accent"
                  : "bg-surface-strong/80 text-muted",
            )}
          >
            {badge.label}
          </span>
        )}
      </Link>
    </li>
  );
}

function DrawerNavItem({
  item,
  href,
  active,
  disabled,
  badge,
  reduce,
  onSelect,
}: {
  item: NavItem;
  href: string;
  active: boolean;
  disabled?: boolean;
  badge: { label: string; tone: "neutral" | "accent" | "danger" } | null;
  reduce: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const iconRef = useRef<AnimatedIconHandle>(null);

  if (disabled) {
    return (
      <li>
        <span
          aria-disabled="true"
          className="flex h-11 w-full cursor-not-allowed items-center justify-between gap-2 rounded-2xl px-3 text-[14px] font-medium text-muted/45"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Icon
              size={18}
              className="flex shrink-0 items-center justify-center text-muted/45 [&>svg]:m-0 [&>svg]:size-[18px]"
              aria-hidden
            />
            <span className="truncate">{item.label}</span>
          </span>
        </span>
      </li>
    );
  }

  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "page" : undefined}
        onMouseEnter={() => !reduce && iconRef.current?.startAnimation()}
        onMouseLeave={() => iconRef.current?.stopAnimation()}
        onClick={(event) => {
          if (!plainClick(event)) return;
          if (!reduce) iconRef.current?.startAnimation();
          onSelect();
        }}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-2xl px-3 text-[14px] font-medium",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          active
            ? "border border-line bg-background text-foreground shadow-xs"
            : "text-muted hover:bg-surface-strong/50 hover:text-foreground",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon
            ref={iconRef}
            size={18}
            className={cn(
              "flex shrink-0 items-center justify-center [&>svg]:m-0 [&>svg]:size-[18px]",
              active ? "text-accent" : "text-muted",
            )}
            aria-hidden
          />
          <span className="truncate">{item.label}</span>
        </span>
        {badge && (
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums",
              badge.tone === "danger"
                ? "bg-danger/12 text-danger"
                : badge.tone === "accent"
                  ? "bg-accent/14 text-accent"
                  : "bg-surface-strong/80 text-muted",
            )}
          >
            {badge.label}
          </span>
        )}
      </Link>
    </li>
  );
}
