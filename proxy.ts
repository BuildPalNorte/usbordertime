import { BUSINESS_PATH, BUSINESS_SUBDOMAIN_HEADER, isBusinessHost } from "@/lib/business-routes";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rewrites `business.usbordertime.com` (and `business.localhost:3000` in dev) into `app/business/*`
 * while keeping `/api/*`, `_next/*`, and static public assets untouched so auth and icons share one deploy.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!isBusinessHost(host)) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  // Already under /business (e.g. direct link) — pass through with the subdomain marker.
  if (pathname === BUSINESS_PATH || pathname.startsWith(`${BUSINESS_PATH}/`)) {
    const headers = new Headers(request.headers);
    headers.set(BUSINESS_SUBDOMAIN_HEADER, "1");
    return NextResponse.next({ request: { headers } });
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? BUSINESS_PATH : `${BUSINESS_PATH}${pathname}`;

  const headers = new Headers(request.headers);
  headers.set(BUSINESS_SUBDOMAIN_HEADER, "1");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: [
    /*
     * Skip API routes, Next.js internals, service worker, manifest, and static files with extensions.
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|css|js|map|json)$).*)",
  ],
};
