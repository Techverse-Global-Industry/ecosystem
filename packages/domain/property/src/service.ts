/** Use cases for TG Housing listings, request basket, agents and rooms (spec §7–§11, §36, §44 D). */
import {
  nextReference,
  type Db,
  type Prisma,
  type PropertyRequestStatus,
  type Tx,
} from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { ensure, type Actor } from "@techverse/platform-auth";
import {
  AgentInput,
  LISTING_PAGE_SIZE,
  ListingInput,
  ListingSearch,
  PropertyError,
  REQUEST_TRANSITIONS,
  RequestInput,
  outcomeFor,
  slugify,
} from "./model.ts";
import {
  canManageListings,
  canProcessPropertyRequest,
  canSubmitPropertyRequest,
  canViewAgentDetails,
  canViewListing,
  canViewPropertyRequest,
} from "./policies.ts";

const userId = (a: Actor) => (a.kind === "user" ? a.userId : null);

/** Public-safe fields only: never the private address, agents, notes or commission. */
const publicSelect = {
  id: true,
  code: true,
  slug: true,
  title: true,
  description: true,
  type: true,
  bedrooms: true,
  bathrooms: true,
  city: true,
  area: true,
  price: true,
  currency: true,
  pricePeriod: true,
  source: true,
  verification: true,
  availability: true,
  listingStatus: true,
  amenities: true,
  isTgControlled: true,
  createdAt: true,
  media: {
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      kind: true,
      storageKey: true,
      streamId: true,
      posterKey: true,
      caption: true,
    },
  },
} satisfies Prisma.PropertySelect;

// ----------------------------------------------------------------- public discovery

export async function searchListings(
  db: Db,
  actor: Actor,
  raw: Record<string, string | string[] | undefined>,
) {
  const flat = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const p = ListingSearch.parse(flat);
  const and: Prisma.PropertyWhereInput[] = [{ listingStatus: "PUBLISHED" }];
  if (p.availability === "available")
    and.push({ availability: { in: ["AVAILABLE", "PENDING_VERIFICATION"] } });
  if (p.q)
    for (const w of p.q.split(/\s+/).slice(0, 5))
      and.push({
        OR: [
          { title: { contains: w, mode: "insensitive" } },
          { area: { contains: w, mode: "insensitive" } },
          { city: { contains: w, mode: "insensitive" } },
          { code: { equals: w.toUpperCase() } },
        ],
      });
  if (p.type) and.push({ type: p.type });
  if (p.city) and.push({ city: { equals: p.city, mode: "insensitive" } });
  if (p.minPrice !== undefined) and.push({ price: { gte: p.minPrice } });
  if (p.maxPrice !== undefined) and.push({ price: { lte: p.maxPrice } });
  if (p.bedrooms !== undefined) and.push({ bedrooms: { gte: p.bedrooms } });
  if (p.verified) and.push({ verification: "VERIFIED" });
  const where = { AND: and };
  const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
    p.sort === "price-asc"
      ? [{ price: "asc" }]
      : p.sort === "price-desc"
        ? [{ price: "desc" }]
        : [{ createdAt: "desc" }, { id: "asc" }];
  const [items, total, cities] = await Promise.all([
    db.property.findMany({
      where,
      select: publicSelect,
      orderBy,
      skip: (p.page - 1) * LISTING_PAGE_SIZE,
      take: LISTING_PAGE_SIZE,
    }),
    db.property.count({ where }),
    db.property.groupBy({
      by: ["city"],
      where: { listingStatus: "PUBLISHED" },
      _count: { _all: true },
      orderBy: { city: "asc" },
    }),
  ]);
  void actor;
  return {
    items,
    total,
    page: p.page,
    pages: Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE)),
    params: p,
    cities: cities.map((c) => ({ city: c.city, count: c._count._all })),
  };
}

export type PublicListing = Awaited<ReturnType<typeof searchListings>>["items"][number];

export async function getListing(db: Db, actor: Actor, slug: string) {
  const p = await db.property.findUnique({
    where: { slug },
    select: {
      ...publicSelect,
      units: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          price: true,
          pricePeriod: true,
          availability: true,
          amenities: true,
        },
      },
    },
  });
  if (!p || !canViewListing(actor, p)) return null;
  return p;
}

/** Published listings per neighbourhood, for the home hero. */
export async function areaSummary(db: Db) {
  const [byArea, verified, types, minPrice] = await Promise.all([
    db.property.groupBy({
      by: ["area", "city"],
      where: { listingStatus: "PUBLISHED" },
      _count: { _all: true },
      orderBy: { _count: { area: "desc" } },
    }),
    db.property.count({ where: { listingStatus: "PUBLISHED", verification: "VERIFIED" } }),
    db.property.groupBy({ by: ["type"], where: { listingStatus: "PUBLISHED" } }),
    db.property.aggregate({
      where: { listingStatus: "PUBLISHED", pricePeriod: "month" },
      _min: { price: true },
    }),
  ]);
  return {
    areas: byArea.map((a) => ({ area: a.area, city: a.city, count: a._count._all })),
    total: byArea.reduce((n, a) => n + a._count._all, 0),
    verified,
    types: types.length,
    fromMonthly: minPrice._min.price,
  };
}

export const publishedListingsByIds = (db: Db, ids: string[]) =>
  db.property.findMany({
    where: { id: { in: ids.slice(0, 5) }, listingStatus: "PUBLISHED" },
    select: publicSelect,
  });

// ----------------------------------------------------------------- request basket

/** One request for several properties (spec §10). Visitors may send it without an account. */
export async function submitPropertyRequest(db: Db, actor: Actor, raw: RequestInput) {
  ensure(canSubmitPropertyRequest(actor));
  const input = RequestInput.parse(raw);
  const ids = [...new Set(input.propertyIds)];
  return db.$transaction(async (tx) => {
    const found = await tx.property.findMany({
      where: { id: { in: ids }, listingStatus: "PUBLISHED" },
      select: { id: true },
    });
    if (found.length !== ids.length)
      throw new PropertyError(
        "NOT_PUBLISHED",
        "One of the selected properties is no longer listed. Remove it and try again.",
      );
    const request = await tx.propertyRequest.create({
      data: {
        reference: await nextReference(tx, "TGH-REQ"),
        customerUserId: userId(actor),
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail || null,
        preferredContact: input.preferredContact,
        notes: input.notes || null,
        items: { create: ids.map((propertyId) => ({ propertyId })) },
        history: { create: { toStatus: "SUBMITTED", changedById: userId(actor) } },
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "property_request.submitted",
      targetType: "PropertyRequest",
      targetId: request.id,
      after: { reference: request.reference, properties: ids.length },
    });
    return request;
  });
}

export async function listMyRequests(db: Db, actor: Actor) {
  const uid = userId(actor);
  if (!uid) return [];
  return db.propertyRequest.findMany({
    where: { customerUserId: uid },
    orderBy: { createdAt: "desc" },
    include: {
      items: { include: { property: { select: { title: true, slug: true, area: true } } } },
    },
  });
}

export async function getRequestForCustomer(db: Db, actor: Actor, reference: string) {
  const r = await db.propertyRequest.findUnique({
    where: { reference },
    include: {
      items: {
        include: { property: { select: { title: true, slug: true, area: true, city: true } } },
      },
      history: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!r || !canViewPropertyRequest(actor, r)) return null;
  return r;
}

// ----------------------------------------------------------------- request processing (staff)

export async function listRequestsForAdmin(
  db: Db,
  actor: Actor,
  status?: PropertyRequestStatus | "OPEN",
) {
  ensure(canProcessPropertyRequest(actor));
  const where: Prisma.PropertyRequestWhereInput =
    status === "OPEN" || !status ? { status: { not: "CLOSED" } } : { status };
  return db.propertyRequest.findMany({
    where,
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { items: true } }, items: { select: { outcome: true } } },
  });
}

/** Everything staff need, including the source agents (internal only). */
export async function getRequestForAdmin(db: Db, actor: Actor, id: string) {
  ensure(canProcessPropertyRequest(actor) && canViewAgentDetails(actor));
  return db.propertyRequest.findUnique({
    where: { id },
    include: {
      history: { orderBy: { createdAt: "asc" } },
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          checks: {
            orderBy: { checkedAt: "desc" },
            take: 3,
            include: { agent: { select: { name: true } } },
          },
          property: { include: { agentLinks: { include: { agent: true } } } },
        },
      },
    },
  });
}

async function transition(
  tx: Tx,
  actor: Actor,
  requestId: string,
  to: PropertyRequestStatus,
  note?: string,
) {
  const r = await tx.propertyRequest.findUnique({ where: { id: requestId } });
  if (!r) throw new PropertyError("NOT_FOUND", "Request not found.");
  if (!REQUEST_TRANSITIONS[r.status].includes(to))
    throw new PropertyError(
      "WRONG_STATE",
      `A request that is ${r.status.toLowerCase().replace(/_/g, " ")} can’t move to ${to.toLowerCase().replace(/_/g, " ")}.`,
    );
  const updated = await tx.propertyRequest.update({
    where: { id: r.id, status: r.status },
    data: {
      status: to,
      assignedToId: r.assignedToId ?? userId(actor),
      closedAt: to === "CLOSED" ? new Date() : null,
    },
  });
  await tx.propertyRequestStatusChange.create({
    data: {
      requestId: r.id,
      fromStatus: r.status,
      toStatus: to,
      changedById: userId(actor),
      note: note || null,
    },
  });
  await writeAudit(tx, {
    app: "HOUSING",
    actor,
    action: "property_request.status_changed",
    targetType: "PropertyRequest",
    targetId: r.id,
    before: { status: r.status },
    after: { status: to },
    reason: note,
  });
  return updated;
}

/** Staff moves: review, start checking, customer contacted, close. Outcomes come from item checks. */
export async function advanceRequest(
  db: Db,
  actor: Actor,
  requestId: string,
  to: "REVIEWING" | "AVAILABILITY_CHECKING" | "CUSTOMER_CONTACTED" | "CLOSED",
  note?: string,
) {
  ensure(canProcessPropertyRequest(actor));
  return db.$transaction((tx) => transition(tx, actor, requestId, to, note));
}

/**
 * Record one availability check for one property in a request (usually by
 * calling its source agent). Updates the property's availability and
 * last-checked time; when every property is checked, the request moves to
 * Options confirmed / Partially available / None available automatically.
 */
export async function recordAvailabilityCheck(
  db: Db,
  actor: Actor,
  input: {
    itemId: string;
    result: "AVAILABLE" | "UNAVAILABLE";
    agentId: string | null;
    notes?: string;
  },
) {
  ensure(canProcessPropertyRequest(actor));
  const staff = userId(actor)!;
  return db.$transaction(async (tx) => {
    const item = await tx.propertyRequestItem.findUnique({
      where: { id: input.itemId },
      include: { request: true, property: true },
    });
    if (!item) throw new PropertyError("NOT_FOUND", "Request item not found.");
    if (item.request.status !== "AVAILABILITY_CHECKING")
      throw new PropertyError(
        "WRONG_STATE",
        "Start availability checking before recording results.",
      );
    const now = new Date();
    await tx.availabilityCheck.create({
      data: {
        propertyId: item.propertyId,
        agentId: input.agentId,
        checkedById: staff,
        result: input.result,
        notes: input.notes || null,
        requestItemId: item.id,
        checkedAt: now,
      },
    });
    await tx.propertyRequestItem.update({
      where: { id: item.id },
      data: { outcome: input.result },
    });
    await tx.property.update({
      where: { id: item.propertyId },
      data: { availability: input.result, lastCheckedAt: now },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "availability.checked",
      targetType: "Property",
      targetId: item.propertyId,
      before: { availability: item.property.availability },
      after: { availability: input.result, request: item.request.reference },
    });

    const items = await tx.propertyRequestItem.findMany({ where: { requestId: item.requestId } });
    if (items.every((i) => i.outcome !== "PENDING")) {
      await transition(
        tx,
        actor,
        item.requestId,
        outcomeFor(items.map((i) => i.outcome as "AVAILABLE" | "UNAVAILABLE")),
        "All properties checked",
      );
    }
  });
}

// ----------------------------------------------------------------- rooms (Mini Service Apartment)

/** Instant room status (spec §11). The property's public availability follows its rooms. */
export async function setUnitAvailability(
  db: Db,
  actor: Actor,
  unitId: string,
  availability: "AVAILABLE" | "OCCUPIED" | "UNAVAILABLE",
) {
  ensure(canManageListings(actor));
  return db.$transaction(async (tx) => {
    const unit = await tx.unit.findUnique({ where: { id: unitId } });
    if (!unit) throw new PropertyError("NOT_FOUND", "Room not found.");
    await tx.unit.update({ where: { id: unit.id }, data: { availability } });
    const siblings = await tx.unit.findMany({
      where: { propertyId: unit.propertyId },
      select: { availability: true },
    });
    const propertyAvailability = siblings.some((s) => s.availability === "AVAILABLE")
      ? "AVAILABLE"
      : siblings.some((s) => s.availability === "OCCUPIED")
        ? "OCCUPIED"
        : "UNAVAILABLE";
    await tx.property.update({
      where: { id: unit.propertyId },
      data: { availability: propertyAvailability, lastCheckedAt: new Date() },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "unit.availability_changed",
      targetType: "Unit",
      targetId: unit.id,
      before: { availability: unit.availability },
      after: { availability },
    });
  });
}

// ----------------------------------------------------------------- listing & agent admin

export async function listListingsForAdmin(db: Db, actor: Actor) {
  ensure(canManageListings(actor));
  return db.property.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      agentLinks: { include: { agent: { select: { name: true } } } },
      _count: { select: { units: true, media: true } },
    },
  });
}

export async function getListingForAdmin(db: Db, actor: Actor, id: string) {
  ensure(canManageListings(actor) && canViewAgentDetails(actor));
  return db.property.findUnique({
    where: { id },
    include: {
      units: {
        orderBy: { name: "asc" },
        include: {
          qrCodes: { where: { revokedAt: null } },
          tenancies: {
            where: { status: "ACTIVE" },
            include: { tenant: { select: { fullName: true } } },
          },
        },
      },
      media: { orderBy: { sortOrder: "asc" } },
      agentLinks: { include: { agent: true } },
      checks: {
        orderBy: { checkedAt: "desc" },
        take: 5,
        include: { agent: { select: { name: true } } },
      },
    },
  });
}

export async function saveListing(db: Db, actor: Actor, id: string | null, raw: ListingInput) {
  ensure(canManageListings(actor));
  const input = ListingInput.parse(raw);
  return db.$transaction(async (tx) => {
    const before = id ? await tx.property.findUnique({ where: { id } }) : null;
    if (id && !before) throw new PropertyError("NOT_FOUND", "Listing not found.");
    const { agentId, ...fields } = input;
    const data = {
      ...fields,
      // A changed source resets verification; agent listings start unconfirmed (spec §8).
      verification:
        before && before.source === fields.source
          ? before.verification
          : fields.source === "AGENT"
            ? ("UNCONFIRMED" as const)
            : (before?.verification ?? ("UNCONFIRMED" as const)),
    };
    const property = before
      ? await tx.property.update({ where: { id: before.id }, data })
      : await tx.property.create({
          data: {
            ...data,
            code: `TGH-P-${String((await tx.property.count()) + 1).padStart(4, "0")}`,
            slug: `${slugify(`${fields.title}-${fields.area}`)}-${Math.random().toString(36).slice(2, 6)}`,
            createdById: userId(actor),
            availability: "PENDING_VERIFICATION",
          },
        });
    if (agentId)
      await tx.propertyAgentLink.upsert({
        where: { propertyId_agentId: { propertyId: property.id, agentId } },
        create: { propertyId: property.id, agentId },
        update: {},
      });
    const action = before
      ? before.listingStatus !== "PUBLISHED" && property.listingStatus === "PUBLISHED"
        ? "listing.approved_published"
        : "listing.updated"
      : "listing.created";
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action,
      targetType: "Property",
      targetId: property.id,
      before: before ?? undefined,
      after: property,
    });
    return property;
  });
}

/** Staff confirmed the property themselves (direct access or visit): mark verified, record the check. */
export async function confirmListing(
  db: Db,
  actor: Actor,
  propertyId: string,
  result: "AVAILABLE" | "UNAVAILABLE",
  notes?: string,
) {
  ensure(canManageListings(actor));
  return db.$transaction(async (tx) => {
    const before = await tx.property.findUnique({ where: { id: propertyId } });
    if (!before) throw new PropertyError("NOT_FOUND", "Listing not found.");
    const now = new Date();
    await tx.availabilityCheck.create({
      data: {
        propertyId,
        checkedById: userId(actor)!,
        result,
        notes: notes || null,
        checkedAt: now,
      },
    });
    const after = await tx.property.update({
      where: { id: propertyId },
      data: { availability: result, verification: "VERIFIED", lastCheckedAt: now },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "listing.verified",
      targetType: "Property",
      targetId: propertyId,
      before: { verification: before.verification, availability: before.availability },
      after: { verification: after.verification, availability: after.availability },
      reason: notes,
    });
  });
}

export async function addListingMedia(
  db: Db,
  actor: Actor,
  propertyId: string,
  media: {
    kind: "PHOTO" | "VIDEO";
    storageKey?: string | null;
    streamId?: string | null;
    caption?: string | null;
  },
) {
  ensure(canManageListings(actor));
  if (media.kind === "VIDEO" && !/^[a-zA-Z0-9_-]{8,64}$/.test(media.streamId ?? ""))
    throw new PropertyError("INVALID_INPUT", "Enter a valid stream video ID.");
  return db.$transaction(async (tx) => {
    const sortOrder = await tx.propertyMedia.count({ where: { propertyId } });
    const m = await tx.propertyMedia.create({
      data: {
        propertyId,
        kind: media.kind,
        storageKey: media.storageKey ?? null,
        streamId: media.streamId ?? null,
        caption: media.caption ?? null,
        sortOrder,
      },
    });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: "listing.media_added",
      targetType: "Property",
      targetId: propertyId,
      after: { kind: m.kind, id: m.id },
    });
    return m;
  });
}

/** Is this stored photo publicly servable? Only when it belongs to a published listing (or staff ask). */
export async function authorizeListingPhoto(db: Db, actor: Actor, storageKey: string) {
  const m = await db.propertyMedia.findFirst({
    where: { OR: [{ storageKey }, { posterKey: storageKey }] },
    include: { property: { select: { listingStatus: true } } },
  });
  if (!m || !canViewListing(actor, m.property)) return null;
  return m;
}

export async function listAgents(db: Db, actor: Actor) {
  ensure(canViewAgentDetails(actor));
  return db.agent.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: {
      properties: {
        include: {
          property: { select: { id: true, title: true, lastCheckedAt: true, availability: true } },
        },
      },
    },
  });
}

export async function saveAgent(db: Db, actor: Actor, id: string | null, raw: AgentInput) {
  ensure(canViewAgentDetails(actor));
  const input = AgentInput.parse(raw);
  return db.$transaction(async (tx) => {
    const before = id ? await tx.agent.findUnique({ where: { id } }) : null;
    const agent = before
      ? await tx.agent.update({ where: { id: before.id }, data: input })
      : await tx.agent.create({
          data: { ...input, code: `AGT-${String((await tx.agent.count()) + 1).padStart(4, "0")}` },
        });
    await writeAudit(tx, {
      app: "HOUSING",
      actor,
      action: before ? "agent.updated" : "agent.created",
      targetType: "Agent",
      targetId: agent.id,
      before: before ?? undefined,
      after: agent,
    });
    return agent;
  });
}

/** Listings whose availability is older than `days` (spec §36: stale data must be detectable). */
export async function staleListings(db: Db, actor: Actor, days = 7) {
  ensure(canManageListings(actor));
  const cutoff = new Date(Date.now() - days * 86_400_000);
  return db.property.findMany({
    where: {
      listingStatus: "PUBLISHED",
      OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: cutoff } }],
    },
    orderBy: { lastCheckedAt: "asc" },
    select: { id: true, title: true, code: true, lastCheckedAt: true, source: true },
  });
}
