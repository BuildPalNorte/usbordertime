import { isCouponStatus, isOfferType } from "@/lib/business";
import { createBusinessCoupon, getBusinessByOwner, listBusinessCoupons } from "@/lib/business.server";
import { badRequest, NO_STORE, serverError, sessionUserId, unauthorized } from "@/lib/session.server";

export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  try {
    const business = await getBusinessByOwner(userId);
    if (!business) return Response.json({ coupons: [] }, { headers: NO_STORE });
    const coupons = await listBusinessCoupons(business.id);
    return Response.json({ coupons }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not load coupons.", error);
  }
}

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

  try {
    const business = await getBusinessByOwner(userId);
    if (!business) {
      return Response.json({ error: "onboarding", code: "onboarding" }, { status: 403, headers: NO_STORE });
    }

    const maxRaw = body.maxRedemptions;
    const maxRedemptions =
      maxRaw === null || maxRaw === undefined || maxRaw === ""
        ? null
        : typeof maxRaw === "number"
          ? maxRaw
          : typeof maxRaw === "string" && maxRaw.trim()
            ? Number(maxRaw)
            : null;

    const result = await createBusinessCoupon(business.id, {
      code: typeof body.code === "string" ? body.code : "",
      title: typeof body.title === "string" ? body.title : "",
      titleEs: typeof body.titleEs === "string" ? body.titleEs : "",
      description: typeof body.description === "string" ? body.description : "",
      offerType: isOfferType(body.offerType) ? body.offerType : "percent_off",
      offerValue: typeof body.offerValue === "string" ? body.offerValue : "",
      terms: typeof body.terms === "string" ? body.terms : "",
      status: isCouponStatus(body.status) ? body.status : "active",
      maxRedemptions,
      startsAt: typeof body.startsAt === "string" ? body.startsAt : null,
      expiresAt: typeof body.expiresAt === "string" ? body.expiresAt : null,
    });

    if (result.status === "invalid") {
      return Response.json({ error: result.code, code: result.code }, { status: 400, headers: NO_STORE });
    }
    if (result.status === "duplicate") {
      return Response.json({ error: "taken", code: "taken" }, { status: 409, headers: NO_STORE });
    }
    return Response.json({ coupon: result.coupon }, { status: 201, headers: NO_STORE });
  } catch (error) {
    return serverError("Could not create coupon.", error);
  }
}
