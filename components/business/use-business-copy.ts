"use client";

import { useLocale } from "@/components/locale-provider";
import { businessError, type BusinessCopy } from "@/lib/business-copy";
import type { Locale } from "@/lib/i18n";

export function useBusinessCopy(): {
  locale: Locale;
  b: BusinessCopy;
  fail: (code?: string) => string;
} {
  const { locale, copy } = useLocale();
  return {
    locale,
    b: copy.business,
    fail: (code) => businessError(code, copy.business),
  };
}
