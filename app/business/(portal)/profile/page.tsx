import { COPY } from "@/lib/i18n";
import { resolveLocale } from "@/lib/locale.server";
import type { Metadata } from "next";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const copy = COPY[locale].business;
  return {
    title: copy.sectionTitle(copy.sections.profile.label),
    robots: { index: false, follow: false },
  };
}

export default function BusinessProfilePage() {
  return null;
}
