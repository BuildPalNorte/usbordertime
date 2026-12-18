/**
 * Client-safe phone country definitions, live national formatting, and E.164-friendly
 * parsing/composition for North American border phone numbers (MX, US, CA).
 */

import type { BorderSide } from "@/lib/business";

export type PhoneCountryId = "mx" | "us" | "ca";

export type PhoneCountry = {
  id: PhoneCountryId;
  iso: "MX" | "US" | "CA";
  dial: "+52" | "+1";
  dialDigits: "52" | "1";
  flag: string;
  placeholder: string;
};

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { id: "mx", iso: "MX", dial: "+52", dialDigits: "52", flag: "🇲🇽", placeholder: "868 000 0000" },
  { id: "us", iso: "US", dial: "+1", dialDigits: "1", flag: "🇺🇸", placeholder: "(956) 000-0000" },
  { id: "ca", iso: "CA", dial: "+1", dialDigits: "1", flag: "🇨🇦", placeholder: "(519) 000-0000" },
] as const;

export function phoneCountryById(id: PhoneCountryId): PhoneCountry {
  return PHONE_COUNTRIES.find((entry) => entry.id === id) ?? PHONE_COUNTRIES[0];
}

export function defaultPhoneCountry(borderSide: BorderSide, locale: "en" | "es"): PhoneCountryId {
  if (borderSide === "us") return "us";
  if (borderSide === "mx") return "mx";
  return locale === "en" ? "us" : "mx";
}

/** Strips non-digits and caps to 10 national digits (standard across MX, US, and CA). */
export function normalizeLocalDigits(raw: string): string {
  return raw.replace(/\D+/g, "").slice(0, 10);
}

/** Formats up to 10 national digits without trapping backspace at punctuation boundaries. */
export function formatLocalPhone(country: PhoneCountryId, raw: string): string {
  const digits = normalizeLocalDigits(raw);
  if (!digits) return "";
  if (country === "mx") {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/**
 * Parses a stored or pasted phone string into a country + up to 10 local digits.
 * Recognizes explicit `+52` / `+1` prefixes as well as 11-digit `1...` and 12-digit `52...` pastes.
 */
export function parsePhoneValue(
  raw: string,
  fallbackCountry: PhoneCountryId,
): { country: PhoneCountryId; localDigits: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { country: fallbackCountry, localDigits: "" };

  const digits = trimmed.replace(/\D+/g, "");
  if (!digits) return { country: fallbackCountry, localDigits: "" };

  if (trimmed.startsWith("+52") || (digits.length === 12 && digits.startsWith("52"))) {
    return { country: "mx", localDigits: digits.slice(2, 12) };
  }
  if (trimmed.startsWith("+1") || (digits.length === 11 && digits.startsWith("1"))) {
    const northAmericaCountry: PhoneCountryId = fallbackCountry === "ca" ? "ca" : "us";
    return { country: northAmericaCountry, localDigits: digits.slice(1, 11) };
  }

  return { country: fallbackCountry, localDigits: digits.slice(0, 10) };
}

/** Composes the stored display value (e.g. `+52 868 123 4567`), or `""` when blank. */
export function composePhoneValue(country: PhoneCountryId, rawLocal: string): string {
  const localDigits = normalizeLocalDigits(rawLocal);
  if (!localDigits) return "";
  const { dial } = phoneCountryById(country);
  return `${dial} ${formatLocalPhone(country, localDigits)}`;
}
