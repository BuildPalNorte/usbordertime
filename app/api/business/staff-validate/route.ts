import { authenticateStaffCounter, validateOrRedeemCoupon } from "@/lib/business.server";
import { badRequest, NO_STORE, serverError } from "@/lib/session.server";
import { tooManyRequests, withinLimit } from "@/lib/throttle.server";

/**
 * Counter validation endpoint for cashiers using Business Code (slug) + Store PIN.
 * Rate-limited per client address so store PINs cannot be brute-forced.
 */
export async function POST(request: Request) {
  const allowed = await withinLimit("business-staff-validate", 40, 60);
  if (!allowed) return tooManyRequests();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return badRequest("Invalid request body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const pin = typeof body.pin === "string" ? body.pin : "";
  if (!slug || !pin.trim()) {
    return badRequest("Enter both your Business Code and Store PIN.");
  }

  try {
    const business = await authenticateStaffCounter(slug, pin);
    if (!business) {
      return Response.json(
        { error: "pin", code: "pin" },
        { status: 401, headers: NO_STORE },
      );
    }

    // Mode "unlock" verifies credentials without checking a coupon yet.
    if (body.mode === "unlock") {
      return Response.json({ business }, { headers: NO_STORE });
    }

    const code = typeof body.code === "string" ? body.code : "";
    const mode = body.mode === "redeem" ? "redeem" : "check";
    const note = typeof body.note === "string" ? body.note : "";
    const claimRef = typeof body.claimRef === "string" ? body.claimRef : "";

    const result = await validateOrRedeemCoupon({
      businessId: business.id,
      rawCode: code,
      mode,
      validatedBy: "staff_pin",
      note,
      claimRef,
    });
    return Response.json({ business, ...result }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not validate coupon.", error);
  }
}
