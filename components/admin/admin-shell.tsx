"use client";

import { SignOutButton } from "@/components/admin/sign-out-button";
import { REDUCED, SPRING } from "@/components/wallet/motion";
import { ThemeSwitch } from "@/components/wallet/theme-switch";
import {
  adminSectionFromPath,
  adminSectionLabel,
  adminSectionPath,
  type AdminSection,
} from "@/lib/admin-routes";
import type { ActivityFilter, StepKey } from "@/lib/admin-insights";
import { formatAgo } from "@/lib/admin-time";
import type { ChatFilter } from "@/lib/admin-usage";
import type { Announcement } from "@/lib/announcement";
import { cn } from "@/lib/cn";
import { haptic } from "@/lib/haptics";
import { ArrowLeftIcon, type ArrowLeftIconHandle } from "@heroicons-animated/react/arrow-left";
import { ArrowTrendingUpIcon } from "@heroicons-animated/react/arrow-trending-up";
import { ArrowsRightLeftIcon } from "@heroicons-animated/react/arrows-right-left";
import { Bars3Icon, type Bars3IconHandle } from "@heroicons-animated/react/bars-3";
import { BoltIcon } from "@heroicons-animated/react/bolt";
import { BuildingStorefrontIcon } from "@heroicons-animated/react/building-storefront";
import { ExclamationTriangleIcon } from "@heroicons-animated/react/exclamation-triangle";
import { MapIcon } from "@heroicons-animated/react/map";
import { MegaphoneIcon, type MegaphoneIconHandle } from "@heroicons-animated/react/megaphone";
import { UsersIcon } from "@heroicons-animated/react/users";
import { VideoCameraIcon } from "@heroicons-animated/react/video-camera";
import { Button, Drawer, Separator, useOverlayState } from "@heroui/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type RefAttributes,
  type SetStateAction,
} from "react";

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
  id: AdminSection;
  label: string;
  subtitle: string;
  group: "operations" | "audience";
  icon: IconComponent;
};

export const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "pulse",
    label: adminSectionLabel("pulse"),
    subtitle: "Live border status, rider opens, and platform health right now.",
    group: "operations",
    icon: BoltIcon,
  },
  {
    id: "crossings",
    label: adminSectionLabel("crossings"),
    subtitle: "Bridge demand, city distribution, feature use, exchange, and check-in chat.",
    group: "operations",
    icon: ArrowsRightLeftIcon,
  },
  {
    id: "map",
    label: adminSectionLabel("map"),
    subtitle: "Where riders came from and how every border port performs spatially.",
    group: "operations",
    icon: MapIcon,
  },
  {
    id: "cameras",
    label: adminSectionLabel("cameras"),
    subtitle: "Live HLS streams, snapshot endpoints, embeds, and provider coverage.",
    group: "operations",
    icon: VideoCameraIcon,
  },
  {
    id: "riders",
    label: adminSectionLabel("riders"),
    subtitle: "Search accounts, inspect onboarding progress, bridges, and invite chains.",
    group: "audience",
    icon: UsersIcon,
  },
  {
    id: "growth",
    label: adminSectionLabel("growth"),
    subtitle: "Arrivals, daily accounts and guests, referral channels, inviters, and campaigns.",
    group: "audience",
    icon: ArrowTrendingUpIcon,
  },
  {
    id: "businesses",
    label: adminSectionLabel("businesses"),
    subtitle: "Review partner waitlist signups, offer ideas, coupon activity, and launch approvals.",
    group: "audience",
    icon: BuildingStorefrontIcon,
  },
  {
    id: "broadcasts",
    label: adminSectionLabel("broadcasts"),
    subtitle: "Send or schedule push notifications and manage the active in-app notice.",
    group: "audience",
    icon: MegaphoneIcon,
  },
] as const;

export type RidersIntent = {
  accountId?: string;
  step?: StepKey;
  activity?: ActivityFilter;
  token: number;
};

export type CrossingsIntent = {
  query?: string;
  chatFilter?: ChatFilter;
  focusChat?: boolean;
  token: number;
};

type AdminNavContextValue = {
  tab: AdminSection;
  openTab: (tab: AdminSection) => void;
  focusAccount: (accountId: string) => void;
  filterRidersByStep: (step: StepKey) => void;
  filterRidersByActivity: (activity: ActivityFilter) => void;
  openCrossings: (options?: { query?: string; chatFilter?: ChatFilter; focusChat?: boolean }) => void;
  ridersIntent: RidersIntent | null;
  clearRidersIntent: () => void;
  crossingsIntent: CrossingsIntent | null;
  clearCrossingsIntent: () => void;
  announcements: Announcement[];
  setAnnouncements: Dispatch<SetStateAction<Announcement[]>>;
};

const AdminNavContext = createContext<AdminNavContextValue | null>(null);

export function useAdminNav(): AdminNavContextValue {
  const ctx = useContext(AdminNavContext);
  if (!ctx) throw new Error("useAdminNav must be used within AdminShell");
  return ctx;
}

export function AdminShell({
  viewer,
  feed,
  now,
  problem,
  accountTotal,
  cameraCount,
  flaggedChatCount,
  waitlistedBusinesses,
  initialAnnouncements,
  panels,
  children,
}: {
  viewer: { name: string; email: string };
  feed: { fetchedAt: string; ports: number } | null;
  now: number;
  problem: boolean;
  accountTotal: number;
  cameraCount: number;
  flaggedChatCount: number;
  waitlistedBusinesses: number;
  initialAnnouncements: Announcement[];
  panels: Record<AdminSection, ReactNode>;
  children?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tab = adminSectionFromPath(pathname) ?? "pulse";
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [ridersIntent, setRidersIntent] = useState<RidersIntent | null>(null);
  const [crossingsIntent, setCrossingsIntent] = useState<CrossingsIntent | null>(null);
  const tokenRef = useRef(0);
  const menuIconRef = useRef<Bars3IconHandle>(null);
  const broadcastIconRef = useRef<MegaphoneIconHandle>(null);
  const desktopBackRef = useRef<ArrowLeftIconHandle>(null);
  const drawerBackRef = useRef<ArrowLeftIconHandle>(null);
  const reduce = useReducedMotion();
  const drawerState = useOverlayState({
    onOpenChange: (open) => {
      haptic(open ? "selection" : "light");
      if (!reduce) {
        menuIconRef.current?.startAnimation();
      }
    },
  });

  const activeAnnouncement = useMemo(
    () => announcements.find((entry) => entry.status === "sent" && entry.active) ?? null,
    [announcements],
  );
  const scheduledCount = useMemo(
    () => announcements.filter((entry) => entry.status === "scheduled").length,
    [announcements],
  );

  const feedAgeMs = feed ? Math.max(0, now - Date.parse(feed.fetchedAt)) : null;
  const feedState: "live" | "aging" | "down" =
    !feed || feedAgeMs === null ? "down" : feedAgeMs > 20 * 60_000 ? "aging" : "live";

  const scrollWorkspaceTop = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    }
  }, [reduce]);

  const beginSectionChange = useCallback(
    (next: AdminSection) => {
      if (next === tab) return;
      haptic("selection");
      setRidersIntent(null);
      setCrossingsIntent(null);
      scrollWorkspaceTop();
    },
    [scrollWorkspaceTop, tab],
  );

  const openTab = useCallback(
    (next: AdminSection) => {
      if (next === tab) return;
      beginSectionChange(next);
      router.push(adminSectionPath(next), NAV);
    },
    [beginSectionChange, router, tab],
  );

  const focusAccount = useCallback(
    (accountId: string) => {
      haptic("selection");
      tokenRef.current += 1;
      setRidersIntent({ accountId, token: tokenRef.current });
      router.push(adminSectionPath("riders"), NAV);
      scrollWorkspaceTop();
    },
    [router, scrollWorkspaceTop],
  );

  const filterRidersByStep = useCallback(
    (step: StepKey) => {
      haptic("selection");
      tokenRef.current += 1;
      setRidersIntent({ step, token: tokenRef.current });
      router.push(adminSectionPath("riders"), NAV);
      scrollWorkspaceTop();
    },
    [router, scrollWorkspaceTop],
  );

  const filterRidersByActivity = useCallback(
    (activity: ActivityFilter) => {
      haptic("selection");
      tokenRef.current += 1;
      setRidersIntent({ activity, token: tokenRef.current });
      router.push(adminSectionPath("riders"), NAV);
      scrollWorkspaceTop();
    },
    [router, scrollWorkspaceTop],
  );

  const openCrossings = useCallback(
    (options?: { query?: string; chatFilter?: ChatFilter; focusChat?: boolean }) => {
      haptic("selection");
      tokenRef.current += 1;
      setCrossingsIntent({ ...options, token: tokenRef.current });
      router.push(adminSectionPath("crossings"), NAV);
      if (!options?.focusChat) scrollWorkspaceTop();
    },
    [router, scrollWorkspaceTop],
  );

  useEffect(() => {
    for (const item of ADMIN_NAV_ITEMS) {
      router.prefetch(adminSectionPath(item.id));
    }
  }, [router]);

  const clearRidersIntent = useCallback(() => setRidersIntent(null), []);
  const clearCrossingsIntent = useCallback(() => setCrossingsIntent(null), []);

  const ctxValue = useMemo<AdminNavContextValue>(
    () => ({
      tab,
      openTab,
      focusAccount,
      filterRidersByStep,
      filterRidersByActivity,
      openCrossings,
      ridersIntent,
      clearRidersIntent,
      crossingsIntent,
      clearCrossingsIntent,
      announcements,
      setAnnouncements,
    }),
    [
      tab,
      openTab,
      focusAccount,
      filterRidersByStep,
      filterRidersByActivity,
      openCrossings,
      ridersIntent,
      clearRidersIntent,
      crossingsIntent,
      clearCrossingsIntent,
      announcements,
    ],
  );

  const activeMeta = ADMIN_NAV_ITEMS.find((item) => item.id === tab) ?? ADMIN_NAV_ITEMS[0];
  const operationsNav = ADMIN_NAV_ITEMS.filter((item) => item.group === "operations");
  const audienceNav = ADMIN_NAV_ITEMS.filter((item) => item.group === "audience");

  const badgeFor = (id: AdminSection): { label: string; tone: "neutral" | "accent" | "danger" } | null => {
    if (id === "crossings" && flaggedChatCount > 0) {
      return { label: `${flaggedChatCount} flagged`, tone: "danger" };
    }
    if (id === "riders" && accountTotal > 0) {
      return { label: accountTotal.toLocaleString("en-US"), tone: "neutral" };
    }
    if (id === "cameras" && cameraCount > 0) {
      return { label: String(cameraCount), tone: "neutral" };
    }
    if (id === "businesses" && waitlistedBusinesses > 0) {
      return { label: `${waitlistedBusinesses} new`, tone: "accent" };
    }
    if (id === "broadcasts") {
      if (activeAnnouncement) return { label: "Live", tone: "accent" };
      if (scheduledCount > 0) return { label: `${scheduledCount} queued`, tone: "neutral" };
    }
    return null;
  };

  const selectDrawerTab = (next: AdminSection) => {
    beginSectionChange(next);
    drawerState.close();
  };

  return (
    <AdminNavContext.Provider value={ctxValue}>
      <div className="min-h-[100dvh] w-full overflow-x-clip bg-background text-foreground lg:flex">
        {/* Desktop translucent sidebar (macOS / iPadOS command shell pattern) */}
        <aside
          aria-label="Admin navigation"
          className={cn(
            "hidden lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line",
            "bg-surface/78 backdrop-blur-xl backdrop-saturate-150",
            "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
          )}
        >
          {/* Brand & Live Feed Status */}
          <div className="px-4 pt-5 pb-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                aria-label="US Border Time"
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
              <span className="rounded-full border border-line bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted">
                Admin
              </span>
            </div>

            <div className="mt-3.5 rounded-2xl border border-line bg-background/80 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[12px] font-medium text-foreground">
                  <span
                    aria-hidden
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      feedState === "live"
                        ? "bg-emerald-500"
                        : feedState === "aging"
                          ? "bg-amber-500"
                          : "bg-danger",
                    )}
                  />
                  {feedState === "down" ? "CBP feed offline" : "CBP feed live"}
                </span>
                {feed && (
                  <span className="text-[11px] text-muted tabular-nums">
                    {formatAgo(feed.fetchedAt, now)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted tabular-nums">
                {feed
                  ? `${feed.ports.toLocaleString("en-US")} land ports synced`
                  : "Waiting for CBP snapshot response"}
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-2">
            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-muted">Operations</p>
              <ul className="space-y-0.5">
                {operationsNav.map((item) => (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    active={tab === item.id}
                    badge={badgeFor(item.id)}
                    reduce={Boolean(reduce)}
                    onSelect={() => beginSectionChange(item.id)}
                  />
                ))}
              </ul>
            </div>

            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-muted">Audience</p>
              <ul className="space-y-0.5">
                {audienceNav.map((item) => (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    active={tab === item.id}
                    badge={badgeFor(item.id)}
                    reduce={Boolean(reduce)}
                    onSelect={() => beginSectionChange(item.id)}
                  />
                ))}
              </ul>
            </div>
          </nav>

          {/* Footer Controls */}
          <div className="border-t border-line p-3">
            <div className="flex items-center justify-between gap-2 px-1.5 pb-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-foreground">{viewer.name}</p>
                <p className="truncate text-[11px] text-muted">{viewer.email}</p>
              </div>
              <ThemeSwitch className="size-9 bg-background border border-line" />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-line pt-2 px-1.5">
              <Link
                href="/"
                onMouseEnter={() => !reduce && desktopBackRef.current?.startAnimation()}
                onMouseLeave={() => desktopBackRef.current?.stopAnimation()}
                className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
              >
                <ArrowLeftIcon ref={desktopBackRef} size={14} className="flex shrink-0 items-center" aria-hidden />
                Back to app
              </Link>
              <SignOutButton />
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile & Tablet Sticky Translucent Header + HeroUI Hamburger Drawer */}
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
                  aria-label="Open navigation menu"
                  onHoverStart={() => !reduce && menuIconRef.current?.startAnimation()}
                  onHoverEnd={() => menuIconRef.current?.stopAnimation()}
                  className="-ml-1.5 relative size-10 rounded-full text-foreground"
                >
                  <Bars3Icon
                    ref={menuIconRef}
                    size={20}
                    className="flex shrink-0 items-center justify-center [&>svg]:m-0 [&>svg]:size-5"
                    aria-hidden
                  />
                  {flaggedChatCount > 0 && (
                    <span
                      aria-hidden
                      className="absolute top-2 right-2 size-2 rounded-full bg-danger ring-2 ring-background"
                    />
                  )}
                </Button>

                <Drawer.Backdrop variant="opaque" className="admin-drawer-backdrop">
                  <Drawer.Content
                    placement="left"
                    className="admin-drawer-content p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]"
                  >
                    <Drawer.Dialog
                      aria-label="Admin navigation"
                      className={cn(
                        "admin-drawer-dialog h-full w-[min(86vw,20rem)] max-w-[20rem] overflow-hidden rounded-[28px] border border-line p-0 text-foreground",
                        "bg-surface/88 backdrop-blur-2xl backdrop-saturate-180",
                        "[@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
                      )}
                    >
                      <Drawer.Header className="gap-3.5 border-b border-line px-4 pt-4 pb-4">
                        <Drawer.Heading className="sr-only">Admin navigation</Drawer.Heading>
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href="/"
                            onClick={() => drawerState.close()}
                            aria-label="US Border Time"
                            className="inline-flex items-center gap-2 rounded-xl px-1 py-0.5 transition-opacity hover:opacity-80 active:opacity-70"
                          >
                            <Image
                              src="/usbt-logo.png"
                              alt="US Border Time"
                              width={303}
                              height={128}
                              priority
                              className="brand-logo h-6 w-auto"
                            />
                            <span className="rounded-full border border-line bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted">
                              Admin
                            </span>
                          </Link>
                          <Drawer.CloseTrigger className="static shrink-0" />
                        </div>

                        <div className="rounded-2xl border border-line bg-background/80 px-3 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-[12px] font-medium text-foreground">
                              <span
                                aria-hidden
                                className={cn(
                                  "size-2 shrink-0 rounded-full",
                                  feedState === "live"
                                    ? "bg-emerald-500"
                                    : feedState === "aging"
                                      ? "bg-amber-500"
                                      : "bg-danger",
                                )}
                              />
                              {feedState === "down" ? "CBP feed offline" : "CBP feed live"}
                            </span>
                            {feed && (
                              <span className="text-[11px] text-muted tabular-nums">
                                {formatAgo(feed.fetchedAt, now)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-muted tabular-nums">
                            {feed
                              ? `${feed.ports.toLocaleString("en-US")} land ports synced`
                              : "Waiting for CBP snapshot response"}
                          </p>
                        </div>
                      </Drawer.Header>

                      <Drawer.Body className="m-0 px-3 py-4 text-foreground">
                        <nav aria-label="Admin sections" className="space-y-5">
                          <div>
                            <p className="px-3 pb-1.5 text-[11px] font-medium text-muted">
                              Operations
                            </p>
                            <ul className="space-y-1">
                              {operationsNav.map((item) => (
                                  <DrawerNavItem
                                    key={item.id}
                                    item={item}
                                    active={tab === item.id}
                                    badge={badgeFor(item.id)}
                                    reduce={Boolean(reduce)}
                                    onSelect={() => selectDrawerTab(item.id)}
                                  />
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className="px-3 pb-1.5 text-[11px] font-medium text-muted">
                              Audience
                            </p>
                            <ul className="space-y-1">
                              {audienceNav.map((item) => (
                                  <DrawerNavItem
                                    key={item.id}
                                    item={item}
                                    active={tab === item.id}
                                    badge={badgeFor(item.id)}
                                    reduce={Boolean(reduce)}
                                    onSelect={() => selectDrawerTab(item.id)}
                                  />
                              ))}
                            </ul>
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
                          <ThemeSwitch className="size-9 border border-line bg-background" />
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href="/"
                            onClick={() => drawerState.close()}
                            onMouseEnter={() => !reduce && drawerBackRef.current?.startAnimation()}
                            onMouseLeave={() => drawerBackRef.current?.stopAnimation()}
                            className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
                          >
                            <ArrowLeftIcon ref={drawerBackRef} size={14} className="flex shrink-0 items-center" aria-hidden />
                            Back to app
                          </Link>
                          <SignOutButton />
                        </div>
                      </Drawer.Footer>
                    </Drawer.Dialog>
                  </Drawer.Content>
                </Drawer.Backdrop>
              </Drawer>

              <Link
                href="/"
                aria-label="US Border Time"
                className="flex items-center gap-2 transition-opacity hover:opacity-80 active:opacity-70"
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-2 rounded-full",
                    feedState === "live"
                      ? "bg-emerald-500"
                      : feedState === "aging"
                        ? "bg-amber-500"
                        : "bg-danger",
                  )}
                />
                <Image
                  src="/usbt-logo.png"
                  alt="US Border Time"
                  width={303}
                  height={128}
                  priority
                  className="brand-logo h-5 w-auto"
                />
                <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
                  Admin
                </span>
              </Link>

              <ThemeSwitch className="size-9" />
            </header>
          </div>

          {/* Workspace Content */}
          <div className="mx-auto flex w-full min-w-0 max-w-[1160px] flex-1 flex-col px-4 pt-5 pb-[max(3rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-8">
            {/* Contextual Workspace Header */}
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-6 border-b border-line">
              <div className="min-w-0">
                <h1 className="text-[28px] leading-[1.08] font-bold tracking-[-0.035em] text-foreground sm:text-[32px]">
                  {activeMeta.label}
                </h1>
                <p className="mt-1.5 max-w-[60ch] text-[14px] leading-snug text-muted">
                  {activeMeta.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {tab !== "broadcasts" && (
                  <Link
                    href={adminSectionPath("broadcasts")}
                    scroll={false}
                    onMouseEnter={() => !reduce && broadcastIconRef.current?.startAnimation()}
                    onMouseLeave={() => broadcastIconRef.current?.stopAnimation()}
                    onClick={(event) => {
                      if (!plainClick(event)) return;
                      if (!reduce) broadcastIconRef.current?.startAnimation();
                      beginSectionChange("broadcasts");
                    }}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-foreground px-4 text-[13px] font-semibold whitespace-nowrap text-background transition-transform duration-100 ease-out active:scale-[0.97]"
                  >
                    <MegaphoneIcon ref={broadcastIconRef} size={16} className="flex shrink-0 items-center" aria-hidden />
                    <span>{activeAnnouncement ? "Manage broadcast" : "New broadcast"}</span>
                  </Link>
                )}
              </div>
            </div>

            {problem && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-[13px] font-medium text-danger"
              >
                <ExclamationTriangleIcon size={16} className="flex shrink-0 items-center" aria-hidden />
                <span>Some database figures could not be read on this load. Refresh to try again.</span>
              </div>
            )}

            {/* Active Panel */}
            <div id="admin-workspace" className="mt-6 min-w-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={
                    tab === "riders"
                      ? `riders-${ridersIntent?.token ?? 0}`
                      : tab === "crossings"
                        ? `crossings-${crossingsIntent?.token ?? 0}`
                        : tab
                  }
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={reduce ? REDUCED : SPRING.snap}
                  className="min-w-0"
                >
                  {panels[tab]}
                </motion.div>
              </AnimatePresence>
              {children}
            </div>
          </div>
        </div>
      </div>
    </AdminNavContext.Provider>
  );
}

function SidebarNavItem({
  item,
  active,
  badge,
  reduce,
  onSelect,
}: {
  item: NavItem;
  active: boolean;
  badge: { label: string; tone: "neutral" | "accent" | "danger" } | null;
  reduce: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const iconRef = useRef<AnimatedIconHandle>(null);

  return (
    <li>
      <Link
        href={adminSectionPath(item.id)}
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
            layoutId="admin-sidebar-pill"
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
  active,
  badge,
  reduce,
  onSelect,
}: {
  item: NavItem;
  active: boolean;
  badge: { label: string; tone: "neutral" | "accent" | "danger" } | null;
  reduce: boolean;
  onSelect: () => void;
}) {
  const Icon = item.icon;
  const iconRef = useRef<AnimatedIconHandle>(null);

  return (
    <li>
      <Link
        href={adminSectionPath(item.id)}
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
