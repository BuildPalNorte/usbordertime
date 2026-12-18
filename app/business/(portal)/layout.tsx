import { BusinessShell } from "@/components/business/business-shell";
import { BusinessSignIn } from "@/components/business/business-sign-in";
import { openBusinessPortal, requestHost } from "@/lib/business.server";
import { COPY } from "@/lib/i18n";
import { resolveLocale } from "@/lib/locale.server";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const copy = COPY[locale].business;
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    robots: { index: false, follow: false },
  };
}

export default function BusinessPortalLayout({ children }: { children: ReactNode }) {
  return (
    <main>
      <Suspense fallback={<BusinessFallback />}>
        <BusinessGate>{children}</BusinessGate>
      </Suspense>
    </main>
  );
}

async function BusinessGate({ children }: { children: ReactNode }) {
  const [opened, host] = await Promise.all([openBusinessPortal(), requestHost()]);
  if (opened.kind === "anonymous") {
    return <BusinessSignIn subdomain={opened.subdomain} host={host} />;
  }
  if (opened.kind === "onboarding") {
    return (
      <BusinessShell
        viewer={opened.viewer}
        subdomain={opened.subdomain}
        host={host}
        initialBusiness={null}
        initialCoupons={[]}
        initialRedemptions={[]}
        now={opened.now}
      >
        {children}
      </BusinessShell>
    );
  }
  return (
    <BusinessShell
      viewer={opened.viewer}
      subdomain={opened.subdomain}
      host={host}
      initialBusiness={opened.business}
      initialCoupons={opened.coupons}
      initialRedemptions={opened.redemptions}
      now={opened.now}
    >
      {children}
    </BusinessShell>
  );
}

function BusinessFallback() {
  return (
    <div aria-busy="true" className="min-h-[100dvh] w-full bg-background lg:flex">
      <div className="hidden lg:flex lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line lg:bg-surface/75 lg:p-4">
        <div className="h-8 w-36 rounded-xl bg-surface-strong shimmer" />
        <div className="mt-4 h-16 rounded-2xl bg-surface-strong shimmer" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-10 rounded-2xl bg-surface-strong/70 shimmer" />
          ))}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pt-8">
        <div className="h-9 w-44 rounded-2xl bg-surface-strong shimmer" />
        <div className="mt-2 h-4 w-80 max-w-full rounded-full bg-surface-strong/70 shimmer" />
        <div className="mt-8 h-32 rounded-3xl bg-surface shimmer" />
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-28 rounded-3xl bg-surface shimmer" />
          ))}
        </div>
      </div>
    </div>
  );
}
