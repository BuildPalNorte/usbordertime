import { describe, expect, it } from "vitest";
import {
  businessChecklist,
  effectiveCouponState,
  evaluateCouponForRedemption,
  evaluateOfferDraft,
  isValidCouponCode,
  normalizeCouponCode,
  slugFromBusinessName,
  whatsappLink,
  type BusinessCoupon,
  type BusinessPartner,
} from "@/lib/business";
import {
  BUSINESS_SECTIONS,
  businessSectionFromPath,
  businessSectionPath,
  businessStaffPath,
  isBusinessHost,
  publicHref,
} from "@/lib/business-routes";
import {
  DEFAULT_ONBOARDING_DRAFT,
  ONBOARDING_STEPS,
  corridorForCity,
  firstNameFromViewer,
  previewCouponCode,
  validateOnboardingStep,
} from "@/lib/business-onboarding";
import {
  composePhoneValue,
  defaultPhoneCountry,
  formatLocalPhone,
  parsePhoneValue,
} from "@/lib/phone";

function sampleBusiness(overrides: Partial<BusinessPartner> = {}): BusinessPartner {
  return {
    id: "biz-1",
    ownerUserId: "user-1",
    ownerEmail: "owner@cafe.mx",
    ownerName: "Ana",
    name: "Café del Puente",
    slug: "cafe-del-puente",
    category: "food_drink",
    borderSide: "mx",
    city: "Matamoros",
    corridor: "Brownsville / Matamoros",
    address: "2 blocks from Nuevo",
    whatsapp: "+52 868 123 4567",
    contactPhone: "",
    website: "",
    hours: "7am-8pm",
    firstOfferIdea: "2x1 iced coffee",
    partnerRep: "Orlando",
    launchIntent: "ready_now",
    status: "waitlisted",
    foundingPartner: true,
    staffPin: "A2B3C4",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...overrides,
  };
}

function sampleCoupon(overrides: Partial<BusinessCoupon> = {}): BusinessCoupon {
  return {
    id: "cpn-1",
    businessId: "biz-1",
    code: "CAFE-2X1",
    title: "2x1 Iced Coffee",
    titleEs: "2x1 en Café Helado",
    description: "Show before paying",
    offerType: "bogo",
    offerValue: "2x1",
    terms: "One per customer per day",
    status: "active",
    maxRedemptions: 50,
    redemptionsCount: 10,
    startsAt: null,
    expiresAt: "2026-12-31T23:59:59.000Z",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...overrides,
  };
}

describe("business-routes", () => {
  it("resolves subdomain vs main-host paths cleanly", () => {
    expect(businessSectionPath("overview", true)).toBe("/");
    expect(businessSectionPath("coupons", true)).toBe("/coupons");
    expect(businessSectionPath("validate", true)).toBe("/validate");
    expect(businessSectionPath("profile", true)).toBe("/profile");
    expect(businessStaffPath(true)).toBe("/staff");

    expect(businessSectionPath("overview", false)).toBe("/business");
    expect(businessSectionPath("coupons", false)).toBe("/business/coupons");
    expect(businessStaffPath(false)).toBe("/business/staff");
  });

  it("parses sections from both /business/* and subdomain paths", () => {
    expect(businessSectionFromPath("/")).toBe("overview");
    expect(businessSectionFromPath("/business")).toBe("overview");
    expect(businessSectionFromPath("/business/")).toBe("overview");
    for (const section of BUSINESS_SECTIONS) {
      expect(businessSectionFromPath(businessSectionPath(section, true))).toBe(section);
      expect(businessSectionFromPath(businessSectionPath(section, false))).toBe(section);
    }
    expect(businessSectionFromPath("/business/staff")).toBeNull();
    expect(businessSectionFromPath("/unknown")).toBeNull();
  });

  it("detects business subdomain hosts", () => {
    expect(isBusinessHost("business.usbordertime.com")).toBe(true);
    expect(isBusinessHost("BUSINESS.USBORDERTIME.COM:443")).toBe(true);
    expect(isBusinessHost("business.localhost:3000")).toBe(true);
    expect(isBusinessHost("www.usbordertime.com")).toBe(false);
    expect(isBusinessHost("usbordertime.com")).toBe(false);
    expect(isBusinessHost("localhost:3000")).toBe(false);
  });

  it("keeps public links on the host this visit is using", () => {
    expect(publicHref("/guides", "localhost:3002")).toBe("/guides");
    expect(publicHref("/privacy", "www.usbordertime.com")).toBe("/privacy");
    expect(publicHref("/terms", "usbordertime.com")).toBe("/terms");
    expect(publicHref("/", null)).toBe("/");
    expect(publicHref("/guides", "business.localhost:3002")).toBe("http://localhost:3002/guides");
    expect(publicHref("/es/guias", "business.localhost:3000")).toBe("http://localhost:3000/es/guias");
    expect(publicHref("/", "business.usbordertime.com")).toBe("https://usbordertime.com/");
    expect(publicHref("/privacy", "BUSINESS.USBORDERTIME.COM:443")).toBe("https://usbordertime.com/privacy");
  });
});

describe("coupon normalization & validation", () => {
  it("normalizes and validates coupon codes", () => {
    expect(normalizeCouponCode("  café 2x1!! ")).toBe("CAFE2X1");
    expect(normalizeCouponCode("cafe--2x1")).toBe("CAFE-2X1");
    expect(isValidCouponCode("CAFE-2X1")).toBe(true);
    expect(isValidCouponCode("AB")).toBe(false);
    expect(isValidCouponCode("-BAD")).toBe(false);
  });

  it("builds URL-safe business slugs", () => {
    expect(slugFromBusinessName("Café del Puente #1")).toBe("cafe-del-puente-1");
    expect(slugFromBusinessName("!!!")).toBe("partner");
  });

  it("evaluates coupon states and redemption eligibility", () => {
    const now = Date.parse("2026-12-18T12:00:00.000Z");

    const active = sampleCoupon();
    expect(effectiveCouponState(active, now)).toBe("active");
    const valid = evaluateCouponForRedemption(active, now);
    expect(valid.ok).toBe(true);
    if (valid.ok) expect(valid.remaining).toBe(40);

    const expired = sampleCoupon({ expiresAt: "2026-12-10T00:00:00.000Z" });
    expect(evaluateCouponForRedemption(expired, now)).toMatchObject({ ok: false, reason: "expired" });

    const scheduled = sampleCoupon({ startsAt: "2026-12-20T00:00:00.000Z" });
    expect(evaluateCouponForRedemption(scheduled, now)).toMatchObject({ ok: false, reason: "not_started" });

    const maxed = sampleCoupon({ maxRedemptions: 10, redemptionsCount: 10 });
    expect(evaluateCouponForRedemption(maxed, now)).toMatchObject({ ok: false, reason: "limit_reached" });

    const paused = sampleCoupon({ status: "paused" });
    expect(evaluateCouponForRedemption(paused, now)).toMatchObject({ ok: false, reason: "paused" });

    const draft = sampleCoupon({ status: "draft" });
    expect(evaluateCouponForRedemption(draft, now)).toMatchObject({ ok: false, reason: "draft" });

    expect(evaluateCouponForRedemption(null, now)).toMatchObject({ ok: false, reason: "not_found" });
  });

  it("coaches offer drafts and builds launch checklists", () => {
    const strong = evaluateOfferDraft({
      title: "2x1 Iced Coffee while you wait",
      offerType: "bogo",
      offerValue: "2x1",
      terms: "One per person per day",
      expiresAt: "2027-01-31",
    });
    expect(strong.score).toBe("strong");
    expect(strong.tips).toHaveLength(0);

    const weak = evaluateOfferDraft({
      title: "Deal",
      offerType: "percent_off",
      offerValue: "5% off",
      terms: "",
      expiresAt: "",
    });
    expect(weak.score).toBe("needs_polish");
    expect(weak.tips.length).toBeGreaterThanOrEqual(3);

    const steps = businessChecklist(sampleBusiness(), [sampleCoupon()], 2);
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(["profile", "coupon", "validate"]);
    expect(whatsappLink("+52 (868) 123-4567")).toBe("https://wa.me/528681234567");
    expect(whatsappLink("123")).toBeNull();
  });
});

describe("business onboarding flow helpers", () => {
  it("matches border cities to their crossing corridor regardless of accents or case", () => {
    expect(corridorForCity("Matamoros")).toContain("Brownsville / Matamoros");
    expect(corridorForCity("brownsville")).toContain("Brownsville / Matamoros");
    expect(corridorForCity("McAllen")).toContain("Hidalgo / Pharr / Reynosa");
    expect(corridorForCity("Ciudad Juárez")).toContain("El Paso / Ciudad Juárez");
    expect(corridorForCity("juarez")).toContain("El Paso / Ciudad Juárez");
    expect(corridorForCity("Unknown Town")).toBeNull();
    expect(corridorForCity("ab")).toBeNull();
  });

  it("validates only the fields required for each step", () => {
    expect(ONBOARDING_STEPS).toEqual(["name", "category", "location", "contact", "launch", "review"]);
    expect(validateOnboardingStep("name", DEFAULT_ONBOARDING_DRAFT)).toBe("name");
    expect(validateOnboardingStep("category", DEFAULT_ONBOARDING_DRAFT)).toBeNull();
    expect(validateOnboardingStep("contact", DEFAULT_ONBOARDING_DRAFT)).toBeNull();
    expect(validateOnboardingStep("launch", DEFAULT_ONBOARDING_DRAFT)).toBeNull();
    expect(validateOnboardingStep("location", DEFAULT_ONBOARDING_DRAFT)).toBe("city");

    const named = { ...DEFAULT_ONBOARDING_DRAFT, name: "Café del Puente" };
    expect(validateOnboardingStep("name", named)).toBeNull();
    expect(validateOnboardingStep("review", named)).toBe("city");

    const ready = { ...named, city: "Matamoros" };
    expect(validateOnboardingStep("location", ready)).toBeNull();
    expect(validateOnboardingStep("review", ready)).toBeNull();
  });

  it("extracts a clean first name and builds deterministic preview codes", () => {
    expect(firstNameFromViewer("Ana Rivera", "ana@cafe.mx")).toBe("Ana");
    expect(firstNameFromViewer("ana@cafe.mx", "ana@cafe.mx")).toBeNull();
    expect(firstNameFromViewer("  ", "ana@cafe.mx")).toBeNull();

    expect(previewCouponCode("Café del Puente", "food_drink")).toBe("CAFE-101");
    expect(previewCouponCode("X", "currency_exchange")).toBe("FX-101");
  });
});

describe("phone formatting and country code helpers", () => {
  it("formats MX and US/CA numbers cleanly without trapping short inputs", () => {
    expect(formatLocalPhone("mx", "868")).toBe("868");
    expect(formatLocalPhone("mx", "868123")).toBe("868 123");
    expect(formatLocalPhone("mx", "8681234567")).toBe("868 123 4567");

    expect(formatLocalPhone("us", "956")).toBe("956");
    expect(formatLocalPhone("us", "956123")).toBe("(956) 123");
    expect(formatLocalPhone("us", "9561234567")).toBe("(956) 123-4567");
    expect(formatLocalPhone("ca", "5195550199")).toBe("(519) 555-0199");
  });

  it("parses stored and pasted numbers and composes international strings", () => {
    expect(parsePhoneValue("+52 868 123 4567", "us")).toEqual({
      country: "mx",
      localDigits: "8681234567",
    });
    expect(parsePhoneValue("+1 (956) 555-0199", "mx")).toEqual({
      country: "us",
      localDigits: "9565550199",
    });
    expect(parsePhoneValue("528681234567", "us")).toEqual({
      country: "mx",
      localDigits: "8681234567",
    });
    expect(parsePhoneValue("", "mx")).toEqual({ country: "mx", localDigits: "" });

    expect(composePhoneValue("mx", "8681234567")).toBe("+52 868 123 4567");
    expect(composePhoneValue("us", "9565550199")).toBe("+1 (956) 555-0199");
    expect(composePhoneValue("mx", "")).toBe("");
    expect(defaultPhoneCountry("us", "es")).toBe("us");
    expect(defaultPhoneCountry("mx", "en")).toBe("mx");
    expect(defaultPhoneCountry("both", "es")).toBe("mx");
    expect(defaultPhoneCountry("both", "en")).toBe("us");
  });
});
