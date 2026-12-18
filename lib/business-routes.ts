import type { Metadata } from "next";

/** Path prefix when accessed on the main host (`localhost:3000/business` or `www.usbordertime.com/business`). */
export const BUSINESS_PATH = "/business";

/** Header set by `proxy.ts` when serving requests from `business.usbordertime.com` (or `business.localhost`). */
export const BUSINESS_SUBDOMAIN_HEADER = "x-business-subdomain";

/** Sections of the Business Partner dashboard, in sidebar order. */
export const BUSINESS_SECTIONS = ["overview", "coupons", "validate", "profile"] as const;

export type BusinessSection = (typeof BUSINESS_SECTIONS)[number];

const SECTION_LABEL: Record<BusinessSection, string> = {
  overview: "Overview",
  coupons: "Coupons",
  validate: "Validate",
  profile: "Profile",
};

export function isBusinessSection(value: string): value is BusinessSection {
  return (BUSINESS_SECTIONS as readonly string[]).includes(value);
}

export function businessSectionLabel(section: BusinessSection): string {
  return SECTION_LABEL[section];
}

/**
 * Resolves the href for a dashboard section.
 * On `business.usbordertime.com`, overview lives at `/` and sections live at `/coupons`, `/validate`, `/profile`.
 * On the main host (e.g. local dev without subdomain), overview lives at `/business` and sections at `/business/<section>`.
 */
export function businessSectionPath(section: BusinessSection, subdomain = false): string {
  if (subdomain) {
    return section === "overview" ? "/" : `/${section}`;
  }
  return section === "overview" ? BUSINESS_PATH : `${BUSINESS_PATH}/${section}`;
}

export function businessStaffPath(subdomain = false): string {
  return subdomain ? "/staff" : `${BUSINESS_PATH}/staff`;
}

/** Reads the active section from either `/business/...` or subdomain `/...` paths. */
export function businessSectionFromPath(pathname: string): BusinessSection | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === "/" || path === BUSINESS_PATH) return "overview";

  const stripped = path.startsWith(`${BUSINESS_PATH}/`)
    ? path.slice(BUSINESS_PATH.length + 1)
    : path.startsWith("/")
      ? path.slice(1)
      : path;

  if (!stripped || stripped.includes("/")) return null;
  const decoded = decodeURIComponent(stripped);
  return isBusinessSection(decoded) ? decoded : null;
}

export function isBusinessHost(hostHeader: string | null | undefined): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.split(":")[0]?.trim().toLowerCase() ?? "";
  return host === "business.usbordertime.com" || host === "business.localhost";
}

/**
 * A public path (guides, privacy, terms, the rider app) on whatever host this visit is using.
 * On the main host the path stays relative, so it keeps the current origin and port.
 * On `business.*` a relative path would be rewritten into the portal, so the link points at the
 * same protocol and port with the `business.` label removed.
 */
export function publicHref(path: string, hostHeader: string | null | undefined): string {
  const route = path.startsWith("/") ? path : `/${path}`;
  const raw = (hostHeader ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (!raw) return route;
  const colon = raw.lastIndexOf(":");
  const hostname = colon > -1 ? raw.slice(0, colon) : raw;
  const port = colon > -1 ? raw.slice(colon + 1) : "";
  if (!hostname.startsWith("business.")) return route;
  const publicHost = hostname.slice("business.".length);
  if (!publicHost) return route;
  const local = publicHost === "localhost" || publicHost.endsWith(".localhost");
  const proto = local ? "http" : "https";
  const keepPort = port !== "" && port !== "80" && port !== "443";
  const authority = keepPort ? `${publicHost}:${port}` : publicHost;
  return `${proto}://${authority}${route}`;
}

export function businessSectionMetadata(section: BusinessSection): Metadata {
  return {
    title: `${SECTION_LABEL[section]} · Border Time Business`,
    robots: { index: false, follow: false },
  };
}
