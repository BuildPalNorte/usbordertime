import { AdminDashboard } from "@/components/admin/dashboard";
import { SignInScreen } from "@/components/wallet/sign-in-screen";
import { openAdmin } from "@/lib/admin.server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

export const instant = false;

export const metadata: Metadata = {
  title: "Border Time Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <main>
      <Suspense fallback={<AdminFallback />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </main>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  const opened = await openAdmin();
  if (opened.kind === "anonymous") return <SignInScreen />;
  if (opened.kind === "denied") notFound();
  return (
    <AdminDashboard viewer={opened.viewer} data={opened.data}>
      {children}
    </AdminDashboard>
  );
}

function AdminFallback() {
  return (
    <div aria-busy="true" className="min-h-[100dvh] w-full bg-background lg:flex">
      {/* Desktop sidebar skeleton */}
      <div className="hidden lg:flex lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line lg:bg-surface/75 lg:p-4">
        <div className="h-8 w-36 rounded-xl bg-surface-strong shimmer" />
        <div className="mt-4 h-16 rounded-2xl bg-surface-strong shimmer" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="h-10 rounded-2xl bg-surface-strong/70 shimmer" />
          ))}
        </div>
      </div>

      {/* Main workspace skeleton */}
      <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pt-8">
        <div className="h-9 w-40 rounded-2xl bg-surface-strong shimmer" />
        <div className="mt-2 h-4 w-72 max-w-full rounded-full bg-surface-strong/70 shimmer" />
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-28 rounded-3xl bg-surface shimmer" />
          ))}
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-28 rounded-3xl bg-surface shimmer" />
          ))}
        </div>
        <div className="mt-6 h-64 rounded-3xl bg-surface shimmer" />
      </div>
    </div>
  );
}
