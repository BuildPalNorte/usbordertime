import { isAdminEmail } from "@/lib/admin.server";
import { getAuth } from "@/lib/auth/server";
import { isBusinessStatus } from "@/lib/business";
import { listAdminBusinesses, setAdminBusinessStatus } from "@/lib/business.server";
import { badRequest, NO_STORE, serverError, unauthorized } from "@/lib/session.server";
import { headers } from "next/headers";

async function requireAdmin(): Promise<string | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user?.id || !isAdminEmail(user.email)) return null;
  return user.id;
}

export async function GET() {
  const adminId = await requireAdmin();
  if (!adminId) return unauthorized();
  try {
    const businesses = await listAdminBusinesses();
    return Response.json({ businesses }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not load businesses.", error);
  }
}

export async function PATCH(request: Request) {
  const adminId = await requireAdmin();
  if (!adminId) return unauthorized();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return badRequest("Invalid request body.");
    body = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const status = body.status;
  if (!id || !isBusinessStatus(status)) {
    return badRequest("Provide a valid business id and status.");
  }

  try {
    const updated = await setAdminBusinessStatus(id, status);
    if (!updated) {
      return Response.json({ error: "Business not found." }, { status: 404, headers: NO_STORE });
    }
    return Response.json({ business: updated }, { headers: NO_STORE });
  } catch (error) {
    return serverError("Could not update business status.", error);
  }
}
