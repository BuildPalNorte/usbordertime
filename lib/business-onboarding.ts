/**
 * Client-safe step definitions, smart presets, validation, and sessionStorage-backed
 * external store for the guided step-by-step business onboarding flow.
 * Do not import server-only modules here.
 */

import {
  CORRIDOR_SUGGESTIONS,
  isBorderSide,
  isBusinessCategory,
  isLaunchIntent,
  normalizeCouponCode,
  slugFromBusinessName,
  type BorderSide,
  type BusinessCategory,
  type LaunchIntent,
} from "@/lib/business";

export const ONBOARDING_STEPS = [
  "name",
  "category",
  "location",
  "contact",
  "launch",
  "review",
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number];

export type OnboardingDraft = {
  name: string;
  category: BusinessCategory;
  borderSide: BorderSide;
  city: string;
  corridor: string;
  address: string;
  whatsapp: string;
  hours: string;
  firstOfferIdea: string;
  launchIntent: LaunchIntent;
  partnerRep: string;
};

export const DEFAULT_ONBOARDING_DRAFT: OnboardingDraft = {
  name: "",
  category: "food_drink",
  borderSide: "mx",
  city: "",
  corridor: "",
  address: "",
  whatsapp: "",
  hours: "",
  firstOfferIdea: "",
  launchIntent: "ready_now",
  partnerRep: "",
};

export type StoredOnboarding = {
  step: OnboardingStepId;
  maxReached: number;
  draft: OnboardingDraft;
};

export const INITIAL_ONBOARDING_STATE: StoredOnboarding = {
  step: "name",
  maxReached: 0,
  draft: DEFAULT_ONBOARDING_DRAFT,
};

export const CITY_PRESETS_BY_SIDE: Record<BorderSide, readonly string[]> = {
  mx: ["Matamoros", "Reynosa", "Nuevo Progreso", "Nuevo Laredo", "Ciudad Juárez", "Tijuana"],
  us: ["Brownsville", "McAllen", "Progreso", "Laredo", "El Paso", "San Ysidro"],
  both: [
    "Matamoros / Brownsville",
    "Reynosa / McAllen",
    "Nuevo Laredo / Laredo",
    "Ciudad Juárez / El Paso",
  ],
};

const CITY_TO_CORRIDOR_INDEX: readonly [string, number][] = [
  ["matamoros", 0],
  ["brownsville", 0],
  ["reynosa", 1],
  ["mcallen", 1],
  ["hidalgo", 1],
  ["pharr", 1],
  ["progreso", 2],
  ["laredo", 3],
  ["juarez", 4],
  ["el paso", 4],
  ["tijuana", 5],
  ["san ysidro", 5],
  ["otay", 5],
  ["nogales", 6],
  ["calexico", 7],
  ["mexicali", 7],
  ["eagle pass", 8],
  ["piedras negras", 8],
  ["del rio", 9],
  ["acuna", 9],
];

function foldText(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Suggests the closest CBP corridor for a border city name, or null when unknown. */
export function corridorForCity(city: string): string | null {
  const folded = foldText(city);
  if (folded.length < 3) return null;
  for (const [needle, index] of CITY_TO_CORRIDOR_INDEX) {
    if (folded.includes(needle)) {
      return CORRIDOR_SUGGESTIONS[index] ?? null;
    }
  }
  return null;
}

/** Returns the error code for a step, or null when the step is ready to advance. */
export function validateOnboardingStep(
  step: OnboardingStepId,
  draft: OnboardingDraft,
): "name" | "city" | null {
  if (step === "name" || step === "review") {
    if (draft.name.trim().length < 2) return "name";
  }
  if (step === "location" || step === "review") {
    if (draft.city.trim().length < 2) return "city";
  }
  return null;
}

/** Extracts a friendly first name when the signed-in profile has a real display name. */
export function firstNameFromViewer(name: string, email: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === email.trim().toLowerCase() || trimmed.includes("@")) {
    return null;
  }
  const first = trimmed.split(/\s+/)[0] ?? "";
  return first.length >= 2 && first.length <= 24 ? first : null;
}

/** Builds a deterministic sample counter code for the live preview card. */
export function previewCouponCode(businessName: string, category: BusinessCategory): string {
  const prefixMap: Record<BusinessCategory, string> = {
    food_drink: "CAFE",
    pharmacy_health: "SALUD",
    currency_exchange: "FX",
    fuel_auto: "AUTO",
    retail_shopping: "SHOP",
    parking_transport: "PARK",
    services: "VIP",
    other: "DEAL",
  };
  const slugHead = slugFromBusinessName(businessName).split("-")[0] ?? "";
  const cleanHead = normalizeCouponCode(slugHead).slice(0, 6);
  const prefix = cleanHead.length >= 3 && cleanHead !== "PARTNE" ? cleanHead : prefixMap[category];
  return `${prefix}-101`;
}

const STORAGE_PREFIX = "usbordertime.business.onboarding.v1.";
const listeners = new Set<() => void>();
const cache = new Map<string, StoredOnboarding>();

function parseStored(raw: string | null): StoredOnboarding {
  if (!raw) return INITIAL_ONBOARDING_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredOnboarding> | null;
    if (!parsed || typeof parsed !== "object" || !parsed.draft || typeof parsed.draft !== "object") {
      return INITIAL_ONBOARDING_STATE;
    }
    const d = parsed.draft as Partial<OnboardingDraft>;
    const draft: OnboardingDraft = {
      name: typeof d.name === "string" ? d.name.slice(0, 80) : "",
      category: isBusinessCategory(d.category) ? d.category : DEFAULT_ONBOARDING_DRAFT.category,
      borderSide: isBorderSide(d.borderSide) ? d.borderSide : DEFAULT_ONBOARDING_DRAFT.borderSide,
      city: typeof d.city === "string" ? d.city.slice(0, 60) : "",
      corridor: typeof d.corridor === "string" ? d.corridor.slice(0, 100) : "",
      address: typeof d.address === "string" ? d.address.slice(0, 160) : "",
      whatsapp: typeof d.whatsapp === "string" ? d.whatsapp.slice(0, 40) : "",
      hours: typeof d.hours === "string" ? d.hours.slice(0, 120) : "",
      firstOfferIdea: typeof d.firstOfferIdea === "string" ? d.firstOfferIdea.slice(0, 300) : "",
      launchIntent: isLaunchIntent(d.launchIntent)
        ? d.launchIntent
        : DEFAULT_ONBOARDING_DRAFT.launchIntent,
      partnerRep: typeof d.partnerRep === "string" ? d.partnerRep.slice(0, 60) : "",
    };
    const step =
      typeof parsed.step === "string" &&
      (ONBOARDING_STEPS as readonly string[]).includes(parsed.step)
        ? (parsed.step as OnboardingStepId)
        : "name";
    const stepIdx = ONBOARDING_STEPS.indexOf(step);
    const maxReached =
      typeof parsed.maxReached === "number" && Number.isFinite(parsed.maxReached)
        ? Math.min(ONBOARDING_STEPS.length - 1, Math.max(stepIdx, Math.floor(parsed.maxReached)))
        : stepIdx;
    return { step, maxReached, draft };
  } catch {
    return INITIAL_ONBOARDING_STATE;
  }
}

function readFromSession(viewerId: string): StoredOnboarding {
  const existing = cache.get(viewerId);
  if (existing) return existing;
  if (typeof window === "undefined") return INITIAL_ONBOARDING_STATE;
  let parsed = INITIAL_ONBOARDING_STATE;
  try {
    parsed = parseStored(window.sessionStorage.getItem(`${STORAGE_PREFIX}${viewerId}`));
  } catch {
    parsed = INITIAL_ONBOARDING_STATE;
  }
  cache.set(viewerId, parsed);
  return parsed;
}

function commit(viewerId: string, next: StoredOnboarding): void {
  cache.set(viewerId, next);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${viewerId}`, JSON.stringify(next));
    } catch {
      // In-memory cache keeps the draft working even if sessionStorage is unavailable.
    }
  }
  for (const listener of listeners) listener();
}

export const businessOnboardingStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot(viewerId: string): StoredOnboarding {
    return readFromSession(viewerId);
  },
  getServerSnapshot(): StoredOnboarding {
    return INITIAL_ONBOARDING_STATE;
  },
  update(viewerId: string, updater: (current: StoredOnboarding) => StoredOnboarding): void {
    const current = readFromSession(viewerId);
    commit(viewerId, updater(current));
  },
  clear(viewerId: string): void {
    cache.set(viewerId, INITIAL_ONBOARDING_STATE);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(`${STORAGE_PREFIX}${viewerId}`);
      } catch {
        // Ignore storage errors.
      }
    }
    for (const listener of listeners) listener();
  },
};
