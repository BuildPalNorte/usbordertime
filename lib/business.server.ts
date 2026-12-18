import { getAuth } from "@/lib/auth/server";
import {
  cleanMultiline,
  cleanText,
  evaluateCouponForRedemption,
  isBorderSide,
  isBusinessCategory,
  isBusinessStatus,
  isCouponStatus,
  isLaunchIntent,
  isOfferType,
  isValidCouponCode,
  normalizeCouponCode,
  normalizeStaffPin,
  slugFromBusinessName,
  type AdminBusinessSummary,
  type BorderSide,
  type BusinessCategory,
  type BusinessCoupon,
  type BusinessPartner,
  type BusinessStatus,
  type CouponRedemption,
  type CouponStatus,
  type LaunchIntent,
  type OfferType,
  type ValidationOutcome,
} from "@/lib/business";
import { BUSINESS_SUBDOMAIN_HEADER, isBusinessHost } from "@/lib/business-routes";
import { database } from "@/lib/db.server";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";

let ensuring: Promise<void> | null = null;

/** Creates the business partner, coupon, and redemption tables on first use. */
export function ensureBusinessTables(): Promise<void> {
  if (!ensuring) {
    const sql = database();
    ensuring = (async () => {
      await sql`
        create table if not exists business_partner (
          id text primary key,
          owner_user_id text not null unique,
          owner_email text not null,
          owner_name text not null,
          name text not null,
          slug text not null unique,
          category text not null default 'other',
          border_side text not null default 'mx',
          city text not null,
          corridor text not null default '',
          address text not null default '',
          whatsapp text not null default '',
          contact_phone text not null default '',
          website text not null default '',
          hours text not null default '',
          first_offer_idea text not null default '',
          partner_rep text not null default '',
          launch_intent text not null default 'soon',
          status text not null default 'waitlisted',
          founding_partner boolean not null default true,
          staff_pin text not null,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now()
        )
      `;
      await sql`
        create index if not exists business_partner_status_idx
        on business_partner (status, created_at desc)
      `;
      await sql`
        create table if not exists business_coupon (
          id text primary key,
          business_id text not null references business_partner(id) on delete cascade,
          code text not null,
          title text not null,
          title_es text not null default '',
          description text not null default '',
          offer_type text not null default 'percent_off',
          offer_value text not null,
          terms text not null default '',
          status text not null default 'draft',
          max_redemptions integer,
          redemptions_count integer not null default 0,
          starts_at timestamptz,
          expires_at timestamptz,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now()
        )
      `;
      await sql`
        create unique index if not exists business_coupon_business_code_idx
        on business_coupon (business_id, upper(code))
      `;
      await sql`
        create index if not exists business_coupon_business_idx
        on business_coupon (business_id, created_at desc)
      `;
      await sql`
        create table if not exists coupon_redemption (
          id text primary key,
          coupon_id text not null references business_coupon(id) on delete cascade,
          business_id text not null references business_partner(id) on delete cascade,
          code_entered text not null,
          claim_ref text,
          validated_by text not null default 'owner',
          note text not null default '',
          redeemed_at timestamptz not null default now()
        )
      `;
      await sql`
        create index if not exists coupon_redemption_business_idx
        on coupon_redemption (business_id, redeemed_at desc)
      `;
    })().catch((error: unknown) => {
      ensuring = null;
      throw error;
    });
  }
  return ensuring;
}

const PIN_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateStaffPin(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += PIN_ALPHABET[bytes[i]! % PIN_ALPHABET.length];
  }
  return out;
}

function pinsMatch(expected: string, candidate: string): boolean {
  const a = Buffer.from(normalizeStaffPin(expected));
  const b = Buffer.from(normalizeStaffPin(candidate));
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function iso(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return new Date().toISOString();
}

function nullableIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
}

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function asBool(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1;
}

type BusinessRow = {
  id: string;
  owner_user_id: string;
  owner_email: string;
  owner_name: string;
  name: string;
  slug: string;
  category: string;
  border_side: string;
  city: string;
  corridor: string;
  address: string;
  whatsapp: string;
  contact_phone: string;
  website: string;
  hours: string;
  first_offer_idea: string;
  partner_rep: string;
  launch_intent: string;
  status: string;
  founding_partner: unknown;
  staff_pin: string;
  created_at: unknown;
  updated_at: unknown;
};

type CouponRow = {
  id: string;
  business_id: string;
  code: string;
  title: string;
  title_es: string;
  description: string;
  offer_type: string;
  offer_value: string;
  terms: string;
  status: string;
  max_redemptions: unknown;
  redemptions_count: unknown;
  starts_at: unknown;
  expires_at: unknown;
  created_at: unknown;
  updated_at: unknown;
};

type RedemptionRow = {
  id: string;
  coupon_id: string;
  business_id: string;
  coupon_code: string;
  coupon_title: string;
  code_entered: string;
  claim_ref: string | null;
  validated_by: string;
  note: string;
  redeemed_at: unknown;
};

function mapBusiness(row: BusinessRow): BusinessPartner {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    ownerEmail: row.owner_email,
    ownerName: row.owner_name,
    name: row.name,
    slug: row.slug,
    category: isBusinessCategory(row.category) ? row.category : "other",
    borderSide: isBorderSide(row.border_side) ? row.border_side : "mx",
    city: row.city,
    corridor: row.corridor ?? "",
    address: row.address ?? "",
    whatsapp: row.whatsapp ?? "",
    contactPhone: row.contact_phone ?? "",
    website: row.website ?? "",
    hours: row.hours ?? "",
    firstOfferIdea: row.first_offer_idea ?? "",
    partnerRep: row.partner_rep ?? "",
    launchIntent: isLaunchIntent(row.launch_intent) ? row.launch_intent : "soon",
    status: isBusinessStatus(row.status) ? row.status : "waitlisted",
    foundingPartner: asBool(row.founding_partner),
    staffPin: row.staff_pin,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapCoupon(row: CouponRow): BusinessCoupon {
  const maxRaw = row.max_redemptions;
  const max =
    maxRaw === null || maxRaw === undefined || maxRaw === ""
      ? null
      : Number.isFinite(Number(maxRaw))
        ? Math.max(1, Math.floor(Number(maxRaw)))
        : null;
  return {
    id: row.id,
    businessId: row.business_id,
    code: row.code,
    title: row.title,
    titleEs: row.title_es ?? "",
    description: row.description ?? "",
    offerType: isOfferType(row.offer_type) ? row.offer_type : "percent_off",
    offerValue: row.offer_value,
    terms: row.terms ?? "",
    status: isCouponStatus(row.status) ? row.status : "draft",
    maxRedemptions: max,
    redemptionsCount: asCount(row.redemptions_count),
    startsAt: nullableIso(row.starts_at),
    expiresAt: nullableIso(row.expires_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapRedemption(row: RedemptionRow): CouponRedemption {
  return {
    id: row.id,
    couponId: row.coupon_id,
    businessId: row.business_id,
    couponCode: row.coupon_code,
    couponTitle: row.coupon_title,
    codeEntered: row.code_entered,
    claimRef: row.claim_ref ?? null,
    validatedBy: row.validated_by === "staff_pin" ? "staff_pin" : "owner",
    note: row.note ?? "",
    redeemedAt: iso(row.redeemed_at),
  };
}

export async function isSubdomainRequest(): Promise<boolean> {
  const h = await headers();
  if (h.get(BUSINESS_SUBDOMAIN_HEADER) === "1") return true;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return isBusinessHost(host);
}

/** The host this request arrived on, port included, so public links can stay on it. */
export async function requestHost(): Promise<string> {
  const h = await headers();
  const raw = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  return raw.split(",")[0]?.trim() ?? "";
}

export type BusinessViewer = {
  id: string;
  name: string;
  email: string;
};

export type BusinessPortalOpen =
  | { kind: "anonymous"; subdomain: boolean }
  | { kind: "onboarding"; viewer: BusinessViewer; subdomain: boolean; now: number }
  | {
      kind: "ready";
      viewer: BusinessViewer;
      subdomain: boolean;
      business: BusinessPartner;
      coupons: BusinessCoupon[];
      redemptions: CouponRedemption[];
      now: number;
    };

export async function openBusinessPortal(): Promise<BusinessPortalOpen> {
  const [reqHeaders, subdomain] = await Promise.all([headers(), isSubdomainRequest()]);
  const session = await getAuth().api.getSession({ headers: reqHeaders });
  const user = session?.user;

  if (!user?.id || !user.email) {
    return { kind: "anonymous", subdomain };
  }

  const viewer: BusinessViewer = {
    id: user.id,
    name: user.name?.trim() || user.email,
    email: user.email,
  };

  const business = await getBusinessByOwner(viewer.id);
  if (!business) {
    return { kind: "onboarding", viewer, subdomain, now: Date.now() };
  }

  const [coupons, redemptions] = await Promise.all([
    listBusinessCoupons(business.id),
    listBusinessRedemptions(business.id, 40),
  ]);

  return {
    kind: "ready",
    viewer,
    subdomain,
    business,
    coupons,
    redemptions,
    now: Date.now(),
  };
}

export async function getBusinessByOwner(ownerUserId: string): Promise<BusinessPartner | null> {
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    select * from business_partner where owner_user_id = ${ownerUserId} limit 1
  `) as BusinessRow[];
  return rows[0] ? mapBusiness(rows[0]) : null;
}

export async function getBusinessBySlug(slug: string): Promise<BusinessPartner | null> {
  const cleaned = slug.trim().toLowerCase();
  if (!cleaned) return null;
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    select * from business_partner where lower(slug) = ${cleaned} limit 1
  `) as BusinessRow[];
  return rows[0] ? mapBusiness(rows[0]) : null;
}

async function allocateUniqueSlug(name: string): Promise<string> {
  const sql = database();
  const base = slugFromBusinessName(name);
  const existing = (await sql`
    select slug from business_partner where slug = ${base} or slug like ${`${base}-%`}
  `) as { slug: string }[];
  const taken = new Set(existing.map((row) => row.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 100; i += 1) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${randomBytes(2).toString("hex")}`;
}

export type CreateBusinessInput = {
  name: string;
  category: BusinessCategory;
  borderSide: BorderSide;
  city: string;
  corridor: string;
  address?: string;
  whatsapp?: string;
  contactPhone?: string;
  website?: string;
  hours?: string;
  firstOfferIdea?: string;
  partnerRep?: string;
  launchIntent?: LaunchIntent;
};

export async function createBusinessPartner(
  owner: BusinessViewer,
  input: CreateBusinessInput,
): Promise<{ status: "created"; business: BusinessPartner } | { status: "exists"; business: BusinessPartner }> {
  await ensureBusinessTables();
  const existing = await getBusinessByOwner(owner.id);
  if (existing) return { status: "exists", business: existing };

  const id = randomUUID();
  const slug = await allocateUniqueSlug(input.name);
  const staffPin = generateStaffPin(6);
  const sql = database();
  const rows = (await sql`
    insert into business_partner (
      id, owner_user_id, owner_email, owner_name,
      name, slug, category, border_side, city, corridor,
      address, whatsapp, contact_phone, website, hours,
      first_offer_idea, partner_rep, launch_intent,
      status, founding_partner, staff_pin
    )
    values (
      ${id}, ${owner.id}, ${owner.email}, ${owner.name},
      ${cleanText(input.name, 80)}, ${slug}, ${input.category}, ${input.borderSide},
      ${cleanText(input.city, 60)}, ${cleanText(input.corridor, 100)},
      ${cleanText(input.address ?? "", 160)}, ${cleanText(input.whatsapp ?? "", 40)},
      ${cleanText(input.contactPhone ?? "", 40)}, ${cleanText(input.website ?? "", 160)},
      ${cleanText(input.hours ?? "", 120)}, ${cleanMultiline(input.firstOfferIdea ?? "", 300)},
      ${cleanText(input.partnerRep ?? "", 60)}, ${input.launchIntent ?? "soon"},
      'waitlisted', true, ${staffPin}
    )
    returning *
  `) as BusinessRow[];

  return { status: "created", business: mapBusiness(rows[0]!) };
}

export type UpdateBusinessInput = Partial<CreateBusinessInput> & {
  rotateStaffPin?: boolean;
};

export async function updateBusinessPartner(
  ownerUserId: string,
  input: UpdateBusinessInput,
): Promise<BusinessPartner | null> {
  await ensureBusinessTables();
  const current = await getBusinessByOwner(ownerUserId);
  if (!current) return null;

  const nextName = input.name !== undefined ? cleanText(input.name, 80) || current.name : current.name;
  const nextCategory = input.category && isBusinessCategory(input.category) ? input.category : current.category;
  const nextBorderSide = input.borderSide && isBorderSide(input.borderSide) ? input.borderSide : current.borderSide;
  const nextCity = input.city !== undefined ? cleanText(input.city, 60) || current.city : current.city;
  const nextCorridor = input.corridor !== undefined ? cleanText(input.corridor, 100) : current.corridor;
  const nextAddress = input.address !== undefined ? cleanText(input.address, 160) : current.address;
  const nextWhatsapp = input.whatsapp !== undefined ? cleanText(input.whatsapp, 40) : current.whatsapp;
  const nextPhone = input.contactPhone !== undefined ? cleanText(input.contactPhone, 40) : current.contactPhone;
  const nextWebsite = input.website !== undefined ? cleanText(input.website, 160) : current.website;
  const nextHours = input.hours !== undefined ? cleanText(input.hours, 120) : current.hours;
  const nextIdea = input.firstOfferIdea !== undefined ? cleanMultiline(input.firstOfferIdea, 300) : current.firstOfferIdea;
  const nextRep = input.partnerRep !== undefined ? cleanText(input.partnerRep, 60) : current.partnerRep;
  const nextIntent =
    input.launchIntent && isLaunchIntent(input.launchIntent) ? input.launchIntent : current.launchIntent;
  const nextPin = input.rotateStaffPin ? generateStaffPin(6) : current.staffPin;

  const sql = database();
  const rows = (await sql`
    update business_partner
    set
      name = ${nextName},
      category = ${nextCategory},
      border_side = ${nextBorderSide},
      city = ${nextCity},
      corridor = ${nextCorridor},
      address = ${nextAddress},
      whatsapp = ${nextWhatsapp},
      contact_phone = ${nextPhone},
      website = ${nextWebsite},
      hours = ${nextHours},
      first_offer_idea = ${nextIdea},
      partner_rep = ${nextRep},
      launch_intent = ${nextIntent},
      staff_pin = ${nextPin},
      updated_at = now()
    where id = ${current.id}
    returning *
  `) as BusinessRow[];

  return rows[0] ? mapBusiness(rows[0]) : null;
}

export async function listBusinessCoupons(businessId: string): Promise<BusinessCoupon[]> {
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    select * from business_coupon
    where business_id = ${businessId}
    order by created_at desc
  `) as CouponRow[];
  return rows.map(mapCoupon);
}

export async function listBusinessRedemptions(businessId: string, limit = 40): Promise<CouponRedemption[]> {
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    select
      r.id,
      r.coupon_id,
      r.business_id,
      c.code as coupon_code,
      c.title as coupon_title,
      r.code_entered,
      r.claim_ref,
      r.validated_by,
      r.note,
      r.redeemed_at
    from coupon_redemption r
    join business_coupon c on c.id = r.coupon_id
    where r.business_id = ${businessId}
    order by r.redeemed_at desc
    limit ${limit}
  `) as RedemptionRow[];
  return rows.map(mapRedemption);
}

export type CreateCouponInput = {
  code: string;
  title: string;
  titleEs?: string;
  description?: string;
  offerType: OfferType;
  offerValue: string;
  terms?: string;
  status?: CouponStatus;
  maxRedemptions?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
};

function parseOptionalDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export async function createBusinessCoupon(
  businessId: string,
  input: CreateCouponInput,
): Promise<
  | { status: "created"; coupon: BusinessCoupon }
  | { status: "invalid"; code: "code" | "title" | "value" | "dates" }
  | { status: "duplicate" }
> {
  await ensureBusinessTables();
  const code = normalizeCouponCode(input.code);
  if (!isValidCouponCode(code)) {
    return { status: "invalid", code: "code" };
  }
  const title = cleanText(input.title, 90);
  if (title.length < 3) {
    return { status: "invalid", code: "title" };
  }
  const offerValue = cleanText(input.offerValue, 36);
  if (!offerValue) {
    return { status: "invalid", code: "value" };
  }
  const offerType: OfferType = isOfferType(input.offerType) ? input.offerType : "percent_off";
  const status: CouponStatus = input.status && isCouponStatus(input.status) ? input.status : "active";
  const maxRedemptions =
    typeof input.maxRedemptions === "number" && Number.isFinite(input.maxRedemptions) && input.maxRedemptions > 0
      ? Math.min(100_000, Math.floor(input.maxRedemptions))
      : null;
  const startsAt = parseOptionalDate(input.startsAt);
  const expiresAt = parseOptionalDate(input.expiresAt);
  if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
    return { status: "invalid", code: "dates" };
  }

  const sql = database();
  const existing = await sql`
    select id from business_coupon
    where business_id = ${businessId} and upper(code) = ${code}
    limit 1
  `;
  if (existing.length > 0) return { status: "duplicate" };

  const id = randomUUID();
  const rows = (await sql`
    insert into business_coupon (
      id, business_id, code, title, title_es, description,
      offer_type, offer_value, terms, status,
      max_redemptions, starts_at, expires_at
    )
    values (
      ${id}, ${businessId}, ${code}, ${title},
      ${cleanText(input.titleEs ?? "", 90)},
      ${cleanMultiline(input.description ?? "", 260)},
      ${offerType}, ${offerValue},
      ${cleanMultiline(input.terms ?? "", 240)},
      ${status}, ${maxRedemptions}, ${startsAt}, ${expiresAt}
    )
    returning *
  `) as CouponRow[];

  return { status: "created", coupon: mapCoupon(rows[0]!) };
}

export type UpdateCouponInput = Partial<CreateCouponInput>;

export async function updateBusinessCoupon(
  businessId: string,
  couponId: string,
  input: UpdateCouponInput,
): Promise<
  | { status: "updated"; coupon: BusinessCoupon }
  | { status: "not_found" }
  | { status: "invalid"; code: "code" | "title" | "value" | "dates" }
  | { status: "duplicate" }
> {
  await ensureBusinessTables();
  const sql = database();
  const existingRows = (await sql`
    select * from business_coupon
    where id = ${couponId} and business_id = ${businessId}
    limit 1
  `) as CouponRow[];
  const current = existingRows[0] ? mapCoupon(existingRows[0]) : null;
  if (!current) return { status: "not_found" };

  const nextCode = input.code !== undefined ? normalizeCouponCode(input.code) : current.code;
  if (!isValidCouponCode(nextCode)) {
    return { status: "invalid", code: "code" };
  }
  if (nextCode !== current.code) {
    const clash = await sql`
      select id from business_coupon
      where business_id = ${businessId} and upper(code) = ${nextCode} and id <> ${couponId}
      limit 1
    `;
    if (clash.length > 0) return { status: "duplicate" };
  }

  const nextTitle = input.title !== undefined ? cleanText(input.title, 90) : current.title;
  if (nextTitle.length < 3) {
    return { status: "invalid", code: "title" };
  }
  const nextOfferValue = input.offerValue !== undefined ? cleanText(input.offerValue, 36) : current.offerValue;
  if (!nextOfferValue) {
    return { status: "invalid", code: "value" };
  }
  const nextOfferType = input.offerType && isOfferType(input.offerType) ? input.offerType : current.offerType;
  const nextStatus = input.status && isCouponStatus(input.status) ? input.status : current.status;
  const nextTitleEs = input.titleEs !== undefined ? cleanText(input.titleEs, 90) : current.titleEs;
  const nextDescription =
    input.description !== undefined ? cleanMultiline(input.description, 260) : current.description;
  const nextTerms = input.terms !== undefined ? cleanMultiline(input.terms, 240) : current.terms;
  const nextMax =
    input.maxRedemptions === undefined
      ? current.maxRedemptions
      : input.maxRedemptions === null
        ? null
        : Number.isFinite(input.maxRedemptions) && input.maxRedemptions > 0
          ? Math.min(100_000, Math.floor(input.maxRedemptions))
          : null;
  const nextStarts = input.startsAt === undefined ? current.startsAt : parseOptionalDate(input.startsAt);
  const nextExpires = input.expiresAt === undefined ? current.expiresAt : parseOptionalDate(input.expiresAt);

  if (nextStarts && nextExpires && Date.parse(nextExpires) <= Date.parse(nextStarts)) {
    return { status: "invalid", code: "dates" };
  }

  const rows = (await sql`
    update business_coupon
    set
      code = ${nextCode},
      title = ${nextTitle},
      title_es = ${nextTitleEs},
      description = ${nextDescription},
      offer_type = ${nextOfferType},
      offer_value = ${nextOfferValue},
      terms = ${nextTerms},
      status = ${nextStatus},
      max_redemptions = ${nextMax},
      starts_at = ${nextStarts},
      expires_at = ${nextExpires},
      updated_at = now()
    where id = ${couponId} and business_id = ${businessId}
    returning *
  `) as CouponRow[];

  return rows[0] ? { status: "updated", coupon: mapCoupon(rows[0]) } : { status: "not_found" };
}

export async function deleteBusinessCoupon(businessId: string, couponId: string): Promise<boolean> {
  await ensureBusinessTables();
  const sql = database();
  const deleted = await sql`
    delete from business_coupon
    where id = ${couponId} and business_id = ${businessId}
    returning id
  `;
  return deleted.length > 0;
}

export type ValidateCouponResult = {
  outcome: ValidationOutcome;
  coupon: BusinessCoupon | null;
  redemption?: CouponRedemption;
};

export async function validateOrRedeemCoupon(params: {
  businessId: string;
  rawCode: string;
  mode: "check" | "redeem";
  validatedBy: "owner" | "staff_pin";
  note?: string;
  claimRef?: string;
}): Promise<ValidateCouponResult> {
  await ensureBusinessTables();
  const code = normalizeCouponCode(params.rawCode);
  if (!code) {
    return {
      outcome: { ok: false, reason: "not_found", message: "Enter a coupon code to validate." },
      coupon: null,
    };
  }

  const sql = database();
  const rows = (await sql`
    select * from business_coupon
    where business_id = ${params.businessId} and upper(code) = ${code}
    limit 1
  `) as CouponRow[];
  const coupon = rows[0] ? mapCoupon(rows[0]) : null;
  const nowMs = Date.now();
  const outcome = evaluateCouponForRedemption(coupon, nowMs);

  if (params.mode === "check" || !outcome.ok || !coupon) {
    return { outcome, coupon };
  }

  // Atomic increment guards against concurrent redemptions exceeding `max_redemptions`.
  const updatedRows = (await sql`
    update business_coupon
    set
      redemptions_count = redemptions_count + 1,
      updated_at = now()
    where id = ${coupon.id}
      and business_id = ${params.businessId}
      and status = 'active'
      and (starts_at is null or starts_at <= now())
      and (expires_at is null or expires_at > now())
      and (max_redemptions is null or redemptions_count < max_redemptions)
    returning *
  `) as CouponRow[];

  if (updatedRows.length === 0) {
    const refreshedRows = (await sql`
      select * from business_coupon where id = ${coupon.id} limit 1
    `) as CouponRow[];
    const refreshed = refreshedRows[0] ? mapCoupon(refreshedRows[0]) : null;
    return {
      outcome: evaluateCouponForRedemption(refreshed, Date.now()),
      coupon: refreshed,
    };
  }

  const updatedCoupon = mapCoupon(updatedRows[0]!);
  const redemptionId = randomUUID();
  const note = cleanText(params.note ?? "", 140);
  const claimRef = cleanText(params.claimRef ?? "", 60) || null;
  const redemptionRows = (await sql`
    insert into coupon_redemption (
      id, coupon_id, business_id, code_entered, claim_ref, validated_by, note
    )
    values (
      ${redemptionId}, ${updatedCoupon.id}, ${params.businessId},
      ${code}, ${claimRef}, ${params.validatedBy}, ${note}
    )
    returning id, coupon_id, business_id, code_entered, claim_ref, validated_by, note, redeemed_at
  `) as Omit<RedemptionRow, "coupon_code" | "coupon_title">[];

  const inserted = redemptionRows[0]!;
  const redemption: CouponRedemption = {
    id: inserted.id,
    couponId: inserted.coupon_id,
    businessId: inserted.business_id,
    couponCode: updatedCoupon.code,
    couponTitle: updatedCoupon.title,
    codeEntered: inserted.code_entered,
    claimRef: inserted.claim_ref ?? null,
    validatedBy: inserted.validated_by === "staff_pin" ? "staff_pin" : "owner",
    note: inserted.note ?? "",
    redeemedAt: iso(inserted.redeemed_at),
  };

  return {
    outcome: {
      ok: true,
      reason: "valid",
      message: "Coupon redeemed and logged.",
      remaining:
        updatedCoupon.maxRedemptions !== null
          ? Math.max(0, updatedCoupon.maxRedemptions - updatedCoupon.redemptionsCount)
          : null,
    },
    coupon: updatedCoupon,
    redemption,
  };
}

export async function authenticateStaffCounter(
  slug: string,
  pin: string,
): Promise<{ id: string; name: string; slug: string; city: string; status: BusinessStatus } | null> {
  const business = await getBusinessBySlug(slug);
  if (!business) return null;
  if (!pinsMatch(business.staffPin, pin)) return null;
  return {
    id: business.id,
    name: business.name,
    slug: business.slug,
    city: business.city,
    status: business.status,
  };
}

/** Admin dashboard view: every business partner with coupon & redemption totals. */
export async function listAdminBusinesses(): Promise<AdminBusinessSummary[]> {
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    select
      b.*,
      (select count(*)::int from business_coupon c where c.business_id = b.id) as coupon_count,
      (
        select count(*)::int from business_coupon c
        where c.business_id = b.id
          and c.status = 'active'
          and (c.expires_at is null or c.expires_at > now())
      ) as active_coupon_count,
      (select count(*)::int from coupon_redemption r where r.business_id = b.id) as redemption_count,
      (select max(r.redeemed_at) from coupon_redemption r where r.business_id = b.id) as last_redemption_at
    from business_partner b
    order by
      case b.status
        when 'waitlisted' then 0
        when 'approved' then 1
        when 'live' then 2
        else 3
      end,
      b.created_at desc
  `) as (BusinessRow & {
    coupon_count: unknown;
    active_coupon_count: unknown;
    redemption_count: unknown;
    last_redemption_at: unknown;
  })[];

  return rows.map((row) => ({
    ...mapBusiness(row),
    couponCount: asCount(row.coupon_count),
    activeCouponCount: asCount(row.active_coupon_count),
    redemptionCount: asCount(row.redemption_count),
    lastRedemptionAt: nullableIso(row.last_redemption_at),
  }));
}

export async function setAdminBusinessStatus(
  businessId: string,
  status: BusinessStatus,
): Promise<BusinessPartner | null> {
  await ensureBusinessTables();
  const sql = database();
  const rows = (await sql`
    update business_partner
    set status = ${status}, updated_at = now()
    where id = ${businessId}
    returning *
  `) as BusinessRow[];
  return rows[0] ? mapBusiness(rows[0]) : null;
}
