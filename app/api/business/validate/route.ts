import { getBusinessByOwner, validateOrRedeemCoupon } from "@/lib/business.server";
import { badRequest, NO_STORE, serverError, sessionUserId, unauthorized } from "@/lib/session.server";

export async function POST(request: Request) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return badRequest("Invalid request body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  const code = typeof body.code === "string" ? body.code : "";
  const mode = body.mode === "redeem" ? "redeem" : "check";
  const note = typeof body.note === "string" ? body.note : "";
  const claimRef = typeof body.claimRef === "string" ? body.claimRef : "";

  try {
    const business = await getBusinessByOwner(userId);
    if (!business) {
      return Response.json({ error: "onboarding", code: "onboarding" }, { status: 403, headers: NO_STORE });
    }

    const result = await validateOrRedeemCoupon({
      businessId: business.id,
      rawCode: code,
      mode,
      validatedBy: "owner",
      note,
      claimRef,
    });
    return Response.json(result, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not validate coupon.", error);
  }
}
