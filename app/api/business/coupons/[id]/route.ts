import { isCouponStatus, isOfferType } from "@/lib/business";
import { deleteBusinessCoupon, getBusinessByOwner, updateBusinessCoupon } from "@/lib/business.server";
import { badRequest, NO_STORE, serverError, sessionUserId, unauthorized } from "@/lib/session.server";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const { id } = await context.params;
  if (!id) return badRequest("Missing coupon id.");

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
    if (!business) return unauthorized();

    const maxRaw = body.maxRedemptions;
    const maxRedemptions =
      maxRaw === undefined
        ? undefined
        : maxRaw === null || maxRaw === ""
          ? null
          : typeof maxRaw === "number"
            ? maxRaw
            : typeof maxRaw === "string" && maxRaw.trim()
              ? Number(maxRaw)
              : null;

    const result = await updateBusinessCoupon(business.id, id, {
      code: typeof body.code === "string" ? body.code : undefined,
      title: typeof body.title === "string" ? body.title : undefined,
      titleEs: typeof body.titleEs === "string" ? body.titleEs : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
      offerType: isOfferType(body.offerType) ? body.offerType : undefined,
      offerValue: typeof body.offerValue === "string" ? body.offerValue : undefined,
      terms: typeof body.terms === "string" ? body.terms : undefined,
      status: isCouponStatus(body.status) ? body.status : undefined,
      maxRedemptions,
      startsAt: body.startsAt === undefined ? undefined : typeof body.startsAt === "string" ? body.startsAt : null,
      expiresAt: body.expiresAt === undefined ? undefined : typeof body.expiresAt === "string" ? body.expiresAt : null,
    });

    if (result.status === "not_found") {
      return Response.json({ error: "not_found", code: "not_found" }, { status: 404, headers: NO_STORE });
    }
    if (result.status === "invalid") {
      return Response.json({ error: result.code, code: result.code }, { status: 400, headers: NO_STORE });
    }
    if (result.status === "duplicate") {
      return Response.json({ error: "taken", code: "taken" }, { status: 409, headers: NO_STORE });
    }
    return Response.json({ coupon: result.coupon }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not update coupon.", error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId();
  if (!userId) return unauthorized();
  const { id } = await context.params;
  if (!id) return badRequest("Missing coupon id.");

  try {
    const business = await getBusinessByOwner(userId);
    if (!business) return unauthorized();
    const deleted = await deleteBusinessCoupon(business.id, id);
    if (!deleted) {
      return Response.json({ error: "not_found", code: "not_found" }, { status: 404, headers: NO_STORE });
    }
    return Response.json({ deleted: true }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not delete coupon.", error);
  }
}
