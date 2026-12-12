"use client";

import { haptic } from "@/lib/haptics";
import { signOutAndReload } from "@/lib/sign-out";
import { useState } from "react";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        if (busy) return;
        setBusy(true);
        haptic("light");
        void (async () => {
          await signOutAndReload();
        })();
      }}
      className="inline-flex min-h-9 items-center rounded-full px-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground active:text-foreground disabled:opacity-50"
    >
      {busy ? "Signing out..." : "Sign out"}
    </button>
  );
}
