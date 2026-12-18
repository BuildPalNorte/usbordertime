/**
 * Client-safe domain types, presets, validation, and redemption rules for Border Time Business.
 * Do not import `next/headers`, `next/cache`, or database modules here.
 */

export const BUSINESS_CATEGORIES = [
  { id: "food_drink", label: "Food & Coffee", labelEs: "Comida y Café" },
  { id: "pharmacy_health", label: "Pharmacy & Health", labelEs: "Farmacia y Salud" },
  { id: "currency_exchange", label: "Currency Exchange", labelEs: "Casa de Cambio" },
  { id: "fuel_auto", label: "Gas, Wash & Auto", labelEs: "Gasolina y Auto" },
  { id: "retail_shopping", label: "Retail & Grocery", labelEs: "Tiendas y Súper" },
  { id: "parking_transport", label: "Parking & Shuttle", labelEs: "Estacionamiento y Transporte" },
  { id: "services", label: "Local Services", labelEs: "Servicios Locales" },
  { id: "other", label: "Other", labelEs: "Otro" },
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number]["id"];

export const BORDER_SIDES = [
  { id: "mx", label: "Mexico side", detail: "Matamoros, Reynosa, Nuevo Laredo, etc." },
  { id: "us", label: "U.S. side", detail: "Brownsville, McAllen, Laredo, El Paso, etc." },
  { id: "both", label: "Both sides", detail: "Locations on both sides of the border" },
] as const;

export type BorderSide = (typeof BORDER_SIDES)[number]["id"];

export const LAUNCH_INTENTS = [
  { id: "ready_now", label: "Ready to run a coupon now", detail: "We have an offer ready to test with customers" },
  { id: "soon", label: "Launching within 30 days", detail: "Reserve our founding partner spot" },
  { id: "exploring", label: "Exploring Border Time", detail: "Keep us updated as deals roll out" },
] as const;

export type LaunchIntent = (typeof LAUNCH_INTENTS)[number]["id"];

export const BUSINESS_STATUSES = ["waitlisted", "approved", "live", "paused"] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];

export const OFFER_TYPES = [
  { id: "percent_off", label: "% Off", placeholder: "15% off" },
  { id: "amount_off", label: "$ Off", placeholder: "$5 off $25+" },
  { id: "free_item", label: "Free Item", placeholder: "Free drink with meal" },
  { id: "bogo", label: "2x1 / BOGO", placeholder: "2x1 iced coffee" },
  { id: "fixed_price", label: "Special Price", placeholder: "$3.99 commuter combo" },
] as const;

export type OfferType = (typeof OFFER_TYPES)[number]["id"];

export const COUPON_STATUSES = ["draft", "active", "paused", "expired"] as const;
export type CouponStatus = (typeof COUPON_STATUSES)[number];

export const CORRIDOR_SUGGESTIONS = [
  "Brownsville / Matamoros (Nuevo · Viejo · Los Tomates)",
  "Hidalgo / Pharr / Reynosa",
  "Progreso / Nuevo Progreso",
  "Laredo / Nuevo Laredo",
  "El Paso / Ciudad Juárez",
  "San Ysidro / Otay Mesa / Tijuana",
  "Nogales / Nogales",
  "Calexico / Mexicali",
  "Eagle Pass / Piedras Negras",
  "Del Rio / Ciudad Acuña",
] as const;

export type CouponTemplate = {
  id: string;
  name: string;
  offerType: OfferType;
  offerValue: string;
  title: string;
  titleEs: string;
  description: string;
  terms: string;
  codePrefix: string;
};

export const COUPON_TEMPLATES: readonly CouponTemplate[] = [
  {
    id: "wait-coffee",
    name: "Coffee while waiting",
    offerType: "bogo",
    offerValue: "2x1",
    title: "2x1 Iced Coffee or Agua Fresca",
    titleEs: "2x1 en Café Helado o Agua Fresca",
    description: "Show this coupon before or right after crossing the bridge.",
    terms: "One per customer per day. Valid on medium or large drinks.",
    codePrefix: "CAFE",
  },
  {
    id: "percent-meal",
    name: "Meal discount",
    offerType: "percent_off",
    offerValue: "15% off",
    title: "15% Off Your Entire Order",
    titleEs: "15% de Descuento en Tu Orden",
    description: "Fresh food minutes from the bridge for Border Time riders.",
    terms: "Valid for dine-in or takeout. Cannot combine with other promos.",
    codePrefix: "EAT",
  },
  {
    id: "free-perk",
    name: "Free add-on",
    offerType: "free_item",
    offerValue: "Free drink",
    title: "Free Drink With Any Main Plate",
    titleEs: "Bebida Gratis en la Compra de un Platillo",
    description: "Refuel after the line with a complimentary drink on us.",
    terms: "Minimum $10 purchase. Show code before paying.",
    codePrefix: "FREE",
  },
  {
    id: "dollar-off",
    name: "Dollar savings",
    offerType: "amount_off",
    offerValue: "$5 off",
    title: "$5 Off Purchases of $25 or More",
    titleEs: "$5 de Descuento en Compras de $25+",
    description: "Instant savings for cross-border shoppers.",
    terms: "One redemption per receipt. Excludes gift cards.",
    codePrefix: "SAVE",
  },
  {
    id: "exchange-rate",
    name: "Exchange bonus",
    offerType: "fixed_price",
    offerValue: "VIP Rate",
    title: "Preferential USD/MXN Exchange Rate",
    titleEs: "Tipo de Cambio Preferencial USD/MXN",
    description: "Show this Border Time coupon at the counter for our best daily spread.",
    terms: "Valid on exchanges of $100 USD or more. Subject to cash availability.",
    codePrefix: "FX",
  },
];

export type BusinessPartner = {
  id: string;
  ownerUserId: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  borderSide: BorderSide;
  city: string;
  corridor: string;
  address: string;
  whatsapp: string;
  contactPhone: string;
  website: string;
  hours: string;
  firstOfferIdea: string;
  partnerRep: string;
  launchIntent: LaunchIntent;
  status: BusinessStatus;
  foundingPartner: boolean;
  staffPin: string;
  createdAt: string;
  updatedAt: string;
};

export type BusinessCoupon = {
  id: string;
  businessId: string;
  code: string;
  title: string;
  titleEs: string;
  description: string;
  offerType: OfferType;
  offerValue: string;
  terms: string;
  status: CouponStatus;
  maxRedemptions: number | null;
  redemptionsCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CouponRedemption = {
  id: string;
  couponId: string;
  businessId: string;
  couponCode: string;
  couponTitle: string;
  codeEntered: string;
  claimRef: string | null;
  validatedBy: "owner" | "staff_pin";
  note: string;
  redeemedAt: string;
};

export type AdminBusinessSummary = BusinessPartner & {
  couponCount: number;
  activeCouponCount: number;
  redemptionCount: number;
  lastRedemptionAt: string | null;
};

export function isBusinessCategory(value: unknown): value is BusinessCategory {
  return typeof value === "string" && BUSINESS_CATEGORIES.some((entry) => entry.id === value);
}

export function isBorderSide(value: unknown): value is BorderSide {
  return typeof value === "string" && BORDER_SIDES.some((entry) => entry.id === value);
}

export function isLaunchIntent(value: unknown): value is LaunchIntent {
  return typeof value === "string" && LAUNCH_INTENTS.some((entry) => entry.id === value);
}

export function isBusinessStatus(value: unknown): value is BusinessStatus {
  return typeof value === "string" && (BUSINESS_STATUSES as readonly string[]).includes(value);
}

export function isOfferType(value: unknown): value is OfferType {
  return typeof value === "string" && OFFER_TYPES.some((entry) => entry.id === value);
}

export function isCouponStatus(value: unknown): value is CouponStatus {
  return typeof value === "string" && (COUPON_STATUSES as readonly string[]).includes(value);
}

export function categoryLabel(category: BusinessCategory): string {
  return BUSINESS_CATEGORIES.find((entry) => entry.id === category)?.label ?? "Other";
}

export function borderSideLabel(side: BorderSide): string {
  return BORDER_SIDES.find((entry) => entry.id === side)?.label ?? side;
}

export function offerTypeLabel(type: OfferType): string {
  return OFFER_TYPES.find((entry) => entry.id === type)?.label ?? type;
}

export function businessStatusMeta(status: BusinessStatus): {
  label: string;
  tone: "default" | "accent" | "danger";
  summary: string;
} {
  switch (status) {
    case "waitlisted":
      return {
        label: "Waitlisted · Founding Partner",
        tone: "accent",
        summary:
          "Your spot is reserved. Build and test coupons with your counter staff now — we'll unlock live placement to Border Time's daily crossers as soon as your corridor opens.",
      };
    case "approved":
      return {
        label: "Approved for Launch",
        tone: "accent",
        summary:
          "Your business is verified. Activate at least one coupon and test counter validation so we can switch you live to Border Time riders.",
      };
    case "live":
      return {
        label: "Live Partner",
        tone: "accent",
        summary:
          "Your business is approved for rider distribution. Active coupons are ready for validation at the counter.",
      };
    case "paused":
      return {
        label: "Paused",
        tone: "danger",
        summary:
          "Your partner listing is currently paused. Contact your Border Time rep or update your profile when ready to resume.",
      };
  }
}

export function slugFromBusinessName(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return base.length >= 2 ? base : "partner";
}

/** Normalizes a coupon code to uppercase letters, digits, and single hyphens (3–20 chars). */
export function normalizeCouponCode(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
}

export function isValidCouponCode(code: string): boolean {
  return /^[A-Z0-9][A-Z0-9-]{2,19}$/.test(code);
}

export function suggestCouponCode(prefix: string, seed = Math.floor(100 + Math.random() * 900)): string {
  const clean = normalizeCouponCode(prefix).replace(/-/g, "").slice(0, 8) || "DEAL";
  const suffix = String(Math.abs(seed) % 1000).padStart(3, "0");
  return `${clean}-${suffix}`;
}

export function normalizeStaffPin(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
}

export type EffectiveCouponState = "active" | "draft" | "paused" | "scheduled" | "expired" | "limit_reached";

export function effectiveCouponState(coupon: BusinessCoupon, nowMs = Date.now()): EffectiveCouponState {
  if (coupon.status === "draft") return "draft";
  if (coupon.status === "paused") return "paused";
  if (coupon.status === "expired") return "expired";
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) <= nowMs) return "expired";
  if (coupon.startsAt && Date.parse(coupon.startsAt) > nowMs) return "scheduled";
  if (coupon.maxRedemptions !== null && coupon.redemptionsCount >= coupon.maxRedemptions) {
    return "limit_reached";
  }
  return "active";
}

export type ValidationOutcome =
  | { ok: true; reason: "valid"; message: string; remaining: number | null }
  | {
      ok: false;
      reason: "not_found" | "draft" | "paused" | "not_started" | "expired" | "limit_reached";
      message: string;
    };

export function evaluateCouponForRedemption(
  coupon: BusinessCoupon | null,
  nowMs = Date.now(),
): ValidationOutcome {
  if (!coupon) {
    return { ok: false, reason: "not_found", message: "No coupon matches that code for this business." };
  }
  const state = effectiveCouponState(coupon, nowMs);
  if (state === "draft") {
    return {
      ok: false,
      reason: "draft",
      message: "This coupon is still a draft. Activate it in Coupons before redeeming.",
    };
  }
  if (state === "paused") {
    return { ok: false, reason: "paused", message: "This coupon is paused and cannot be redeemed right now." };
  }
  if (state === "scheduled") {
    return { ok: false, reason: "not_started", message: "This coupon has not started yet." };
  }
  if (state === "expired") {
    return { ok: false, reason: "expired", message: "This coupon has expired." };
  }
  if (state === "limit_reached") {
    return { ok: false, reason: "limit_reached", message: "This coupon has reached its redemption limit." };
  }
  const remaining =
    coupon.maxRedemptions !== null ? Math.max(0, coupon.maxRedemptions - coupon.redemptionsCount) : null;
  return {
    ok: true,
    reason: "valid",
    message:
      remaining !== null
        ? `Valid coupon · ${remaining} redemption${remaining === 1 ? "" : "s"} left.`
        : "Valid coupon · Ready to redeem at the counter.",
    remaining,
  };
}

export type OfferTipId = "title_short" | "value_short" | "percent_weak" | "needs_expiry" | "needs_terms";

export type OfferQualityFeedback = {
  score: "strong" | "good" | "needs_polish";
  tips: OfferTipId[];
};

/** Gentle coaching so partners publish clear, high-trust coupons rather than vague promos. */
export function evaluateOfferDraft(draft: {
  title: string;
  offerType: OfferType;
  offerValue: string;
  terms: string;
  expiresAt: string;
}): OfferQualityFeedback {
  const tips: OfferTipId[] = [];
  const title = draft.title.trim();
  const value = draft.offerValue.trim();

  if (title.length < 8) tips.push("title_short");
  if (value.length < 2) tips.push("value_short");
  if (draft.offerType === "percent_off") {
    const match = value.match(/(\d+)/);
    if (match && Number(match[1]) < 10) tips.push("percent_weak");
  }
  if (!draft.expiresAt.trim()) tips.push("needs_expiry");
  if (!draft.terms.trim()) tips.push("needs_terms");

  if (tips.length === 0) return { score: "strong", tips };
  if (tips.length <= 2) return { score: "good", tips };
  return { score: "needs_polish", tips };
}

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, max);
}

export function cleanMultiline(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function whatsappLink(raw: string): string | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}`;
}

export function businessChecklist(
  business: BusinessPartner,
  coupons: readonly BusinessCoupon[],
  redemptionsCount: number,
): { id: string; label: string; done: boolean; detail: string }[] {
  const hasCoupon = coupons.length > 0;
  const hasActiveCoupon = coupons.some((coupon) => effectiveCouponState(coupon) === "active");
  const testedValidation = redemptionsCount > 0;
  const approved = business.status === "approved" || business.status === "live";

  return [
    {
      id: "profile",
      label: "Founding partner application submitted",
      done: true,
      detail: `${business.name} · ${business.city}`,
    },
    {
      id: "coupon",
      label: "Create your first rider coupon",
      done: hasCoupon,
      detail: hasActiveCoupon
        ? `${coupons.length} coupon${coupons.length === 1 ? "" : "s"} ready for validation`
        : hasCoupon
          ? "Draft saved — activate it when ready to test"
          : "Use a template to draft an offer in under a minute",
    },
    {
      id: "validate",
      label: "Test counter validation once",
      done: testedValidation,
      detail: testedValidation
        ? `${redemptionsCount} validation${redemptionsCount === 1 ? "" : "s"} logged`
        : "Try validating your code from Validate or the Staff Counter link",
    },
    {
      id: "launch",
      label: "Border Time approval & rider distribution",
      done: approved,
      detail:
        business.status === "live"
          ? "Approved and live for Border Time riders"
          : business.status === "approved"
            ? "Approved — queued for corridor launch"
            : "Our partner team reviews applications in order of completion",
    },
  ];
}
