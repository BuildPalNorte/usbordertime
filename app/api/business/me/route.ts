import { getAuth } from "@/lib/auth/server";
import {
  cleanMultiline,
  cleanText,
  isBorderSide,
  isBusinessCategory,
  isLaunchIntent,
} from "@/lib/business";
import {
  createBusinessPartner,
  getBusinessByOwner,
  listBusinessCoupons,
  listBusinessRedemptions,
  updateBusinessPartner,
} from "@/lib/business.server";
import { badRequest, NO_STORE, serverError, unauthorized } from "@/lib/session.server";
import { headers } from "next/headers";

async function requireViewer() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email, name: user.name?.trim() || user.email };
}

export async function GET() {
  const viewer = await requireViewer();
  if (!viewer) return unauthorized();
  try {
    const business = await getBusinessByOwner(viewer.id);
    if (!business) {
      return Response.json({ business: null, coupons: [], redemptions: [] }, { headers: NO_STORE });
    }
    const [coupons, redemptions] = await Promise.all([
      listBusinessCoupons(business.id),
      listBusinessRedemptions(business.id, 40),
    ]);
    return Response.json({ business, coupons, redemptions }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not load your business account.", error);
  }
}

export async function POST(request: Request) {
  const viewer = await requireViewer();
  if (!viewer) return unauthorized();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return badRequest("Invalid request body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  const name = cleanText(body.name, 80);
  const city = cleanText(body.city, 60);
  const corridor = cleanText(body.corridor, 100);
  if (name.length < 2) return Response.json({ error: "name", code: "name" }, { status: 400, headers: NO_STORE });
  if (city.length < 2) return Response.json({ error: "city", code: "city" }, { status: 400, headers: NO_STORE });

  const category = isBusinessCategory(body.category) ? body.category : "other";
  const borderSide = isBorderSide(body.borderSide) ? body.borderSide : "mx";
  const launchIntent = isLaunchIntent(body.launchIntent) ? body.launchIntent : "soon";

  try {
    const result = await createBusinessPartner(viewer, {
      name,
      category,
      borderSide,
      city,
      corridor: corridor || city,
      address: cleanText(body.address, 160),
      whatsapp: cleanText(body.whatsapp, 40),
      contactPhone: cleanText(body.contactPhone, 40),
      website: cleanText(body.website, 160),
      hours: cleanText(body.hours, 120),
      firstOfferIdea: cleanMultiline(body.firstOfferIdea, 300),
      partnerRep: cleanText(body.partnerRep, 60),
      launchIntent,
    });
    return Response.json(
      { business: result.business, existed: result.status === "exists" },
      { status: result.status === "created" ? 201 : 200, headers: NO_STORE },
    );
  } catch (error) {
    return serverError("Could not save your business application.", error);
  }
}

export async function PATCH(request: Request) {
  const viewer = await requireViewer();
  if (!viewer) return unauthorized();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return badRequest("Invalid request body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  if (body.name !== undefined && cleanText(body.name, 80).length < 2) {
    return Response.json({ error: "name", code: "name" }, { status: 400, headers: NO_STORE });
  }
  if (body.city !== undefined && cleanText(body.city, 60).length < 2) {
    return Response.json({ error: "city", code: "city" }, { status: 400, headers: NO_STORE });
  }

  try {
    const updated = await updateBusinessPartner(viewer.id, {
      name: body.name !== undefined ? cleanText(body.name, 80) : undefined,
      category: isBusinessCategory(body.category) ? body.category : undefined,
      borderSide: isBorderSide(body.borderSide) ? body.borderSide : undefined,
      city: body.city !== undefined ? cleanText(body.city, 60) : undefined,
      corridor: body.corridor !== undefined ? cleanText(body.corridor, 100) : undefined,
      address: body.address !== undefined ? cleanText(body.address, 160) : undefined,
      whatsapp: body.whatsapp !== undefined ? cleanText(body.whatsapp, 40) : undefined,
      contactPhone: body.contactPhone !== undefined ? cleanText(body.contactPhone, 40) : undefined,
      website: body.website !== undefined ? cleanText(body.website, 160) : undefined,
      hours: body.hours !== undefined ? cleanText(body.hours, 120) : undefined,
      firstOfferIdea: body.firstOfferIdea !== undefined ? cleanMultiline(body.firstOfferIdea, 300) : undefined,
      partnerRep: body.partnerRep !== undefined ? cleanText(body.partnerRep, 60) : undefined,
      launchIntent: isLaunchIntent(body.launchIntent) ? body.launchIntent : undefined,
      rotateStaffPin: body.rotateStaffPin === true,
    });
    if (!updated) {
      return Response.json({ error: "not_found", code: "not_found" }, { status: 404, headers: NO_STORE });
    }
    return Response.json({ business: updated }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not update your business profile.", error);
  }
}
