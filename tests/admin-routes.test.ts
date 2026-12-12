import { describe, expect, it } from "vitest";
import {
  ADMIN_SECTIONS,
  adminSectionFromPath,
  adminSectionPath,
  isAdminSection,
} from "@/lib/admin-routes";

describe("adminSectionPath", () => {
  it("keeps Pulse at /admin and nests the rest", () => {
    expect(adminSectionPath("pulse")).toBe("/admin");
    expect(adminSectionPath("crossings")).toBe("/admin/crossings");
    expect(adminSectionPath("broadcasts")).toBe("/admin/broadcasts");
  });
});

describe("adminSectionFromPath", () => {
  it("reads each section, including a trailing slash", () => {
    expect(adminSectionFromPath("/admin")).toBe("pulse");
    expect(adminSectionFromPath("/admin/")).toBe("pulse");
    for (const section of ADMIN_SECTIONS) {
      if (section === "pulse") continue;
      expect(adminSectionFromPath(adminSectionPath(section))).toBe(section);
    }
  });

  it("rejects a path that is not a section", () => {
    expect(adminSectionFromPath("/admin/nope")).toBeNull();
    expect(adminSectionFromPath("/admin/crossings/extra")).toBeNull();
    expect(adminSectionFromPath("/")).toBeNull();
    expect(isAdminSection("overview")).toBe(false);
  });
});
