"use client";

import { publicHref } from "@/lib/business-routes";
import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

function clientHost(): string {
  return window.location.host;
}

/** Public path for the host in the address bar. The server host is the first paint. */
export function usePublicHref(path: string, serverHost: string): string {
  const host = useSyncExternalStore(subscribe, clientHost, () => serverHost);
  return publicHref(path, host);
}
