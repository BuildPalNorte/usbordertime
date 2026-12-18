import { ADMIN_PATH } from "@/lib/routes";
import type { Metadata } from "next";

/** Sections of `/admin`, in sidebar order. Pulse is the index path. */
export const ADMIN_SECTIONS = [
  "pulse",
  "crossings",
  "map",
  "cameras",
  "riders",
  "growth",
  "businesses",
  "broadcasts",
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];

const SECTION_LABEL: Record<AdminSection, string> = {
  pulse: "Pulse",
  crossings: "Crossings",
  map: "Map",
  cameras: "Cameras",
  riders: "Riders",
  growth: "Growth",
  businesses: "Businesses",
  broadcasts: "Broadcasts",
};

export function isAdminSection(value: string): value is AdminSection {
  return (ADMIN_SECTIONS as readonly string[]).includes(value);
}

export function adminSectionLabel(section: AdminSection): string {
  return SECTION_LABEL[section];
}

/** Pulse lives at `/admin`. Every other section is `/admin/<section>`. */
export function adminSectionPath(section: AdminSection): string {
  return section === "pulse" ? ADMIN_PATH : `${ADMIN_PATH}/${section}`;
}

/** The section this path shows. Null when it is not an admin section. */
export function adminSectionFromPath(pathname: string): AdminSection | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === ADMIN_PATH) return "pulse";
  const prefix = `${ADMIN_PATH}/`;
  if (!path.startsWith(prefix)) return null;
  const section = decodeURIComponent(path.slice(prefix.length));
  if (section.includes("/")) return null;
  return isAdminSection(section) ? section : null;
}

export function adminSectionMetadata(section: AdminSection): Metadata {
  return {
    title: `${SECTION_LABEL[section]} · Border Time Admin`,
    robots: { index: false, follow: false },
  };
}
