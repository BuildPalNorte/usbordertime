import { StaffValidator } from "@/components/business/staff-validator";
import { isSubdomainRequest, requestHost } from "@/lib/business.server";
import { COPY } from "@/lib/i18n";
import { resolveLocale } from "@/lib/locale.server";
import type { Metadata } from "next";
import { Suspense } from "react";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const copy = COPY[locale].business;
  return {
    title: copy.sectionTitle(copy.staff.badge),
    robots: { index: false, follow: false },
  };
}

export default function StaffCounterPage() {
  return (
    <Suspense fallback={<StaffFallback />}>
      <StaffCounterGate />
    </Suspense>
  );
}

async function StaffCounterGate() {
  const [subdomain, host] = await Promise.all([isSubdomainRequest(), requestHost()]);
  return <StaffValidator subdomain={subdomain} host={host} />;
}

function StaffFallback() {
  return (
    <div aria-busy="true" className="min-h-[100dvh] w-full bg-background px-4 py-12">
      <div className="mx-auto max-w-xl">
        <div className="h-80 rounded-3xl bg-surface shimmer" />
      </div>
    </div>
  );
}
