/**
 * Development/staging seed. ALL PEOPLE, PROPERTIES, AGENTS AND PRICES BELOW ARE
 * FICTIONAL DEMO DATA (emails use the reserved example.com domain). Never run in
 * production: the script refuses when NODE_ENV=production.
 *
 *   pnpm db:seed            # seeds an empty database
 *
 * Every seeded account uses SEED_DEFAULT_PASSWORD (see .env.example).
 */
import { hash } from "@node-rs/argon2";
import { createDb, nextReference, type AppKey, type AppRole } from "../src/index.ts";
import { seedExtras } from "./seed-extras.ts";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo data in production.");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
const password = process.env.SEED_DEFAULT_PASSWORD;
if (!url || !password) {
  console.error("DATABASE_URL and SEED_DEFAULT_PASSWORD are required (copy .env.example to .env).");
  process.exit(1);
}

const db = createDb(url);

async function main() {
  if (await db.businessEntity.findUnique({ where: { code: "TVG" } })) {
    console.log("Base data already seeded.", await seedExtras(db));
    return;
  }
  // Same argon2id parameters as @techverse/platform-auth (seed can't import it: auth depends on db).
  const passwordHash = await hash(password!, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

  async function person(
    email: string,
    displayName: string,
    roles: [AppKey, AppRole][],
    phone?: string,
  ) {
    const user = await db.user.create({
      data: {
        email,
        phone,
        displayName,
        emailVerified: true,
        memberships: { create: roles.map(([app, role]) => ({ app, role })) },
      },
    });
    // Better Auth credential account (password lives here, never on the user row).
    await db.account.create({
      data: {
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password: passwordHash,
      },
    });
    return user;
  }

  // ---------------------------------------------------------------- people
  const adminNames = [
    "Kossi Agbo",
    "Afiavi Houngbo",
    "Sèna Dossou",
    "Rachidi Bello",
    "Nadège Ahouansou",
    "Tobi Adeyemi",
  ];
  const admins = [];
  for (const [i, name] of adminNames.entries()) {
    const u = await person(`admin${i + 1}@example.com`, name, [["MANAGEMENT", "MANAGEMENT_ADMIN"]]);
    await db.adminProfile.create({
      data: { userId: u.id, fullName: name, title: "TG Management admin" },
    });
    admins.push(u);
  }

  const housingAdmin = await person("housing.admin@example.com", "Gloria Akpovi", [
    ["HOUSING", "HOUSING_ADMIN"],
  ]);
  await person("housing.ops@example.com", "Ismaël Zinsou", [["HOUSING", "HOUSING_ADMIN"]]);
  await person("content.admin@example.com", "Femi Okonkwo", [["TECHVERSE", "CONTENT_ADMIN"]]);

  const creatorNames = [
    "Bénédicte Hounkpè",
    "Yao Mensah",
    "Chiamaka Eze",
    "Romaric Gbaguidi",
    "Aïcha Soulé",
  ];
  const creators = [];
  for (const [i, name] of creatorNames.entries()) {
    const u = await person(`events${i + 1}@example.com`, name, [["HOUSING", "EVENT_CREATOR"]]);
    creators.push(await db.eventCreator.create({ data: { userId: u.id, displayName: name } }));
  }

  const tenantUsers = [
    await person(
      "tenant1@example.com",
      "Mawuli Kpadonou",
      [["HOUSING", "TENANT"]],
      "+22901970000001",
    ),
    await person(
      "tenant2@example.com",
      "Esther Adjovi",
      [["HOUSING", "TENANT"]],
      "+22901970000002",
    ),
    await person(
      "tenant3@example.com",
      "Samuel Olatunji",
      [["HOUSING", "TENANT"]],
      "+22901970000003",
    ),
  ];
  await person("student1@example.com", "Prince Hounsou", [["TECHVERSE", "CUSTOMER"]]);
  await person("student2@example.com", "Blessing Nwosu", [["TECHVERSE", "CUSTOMER"]]);

  // ---------------------------------------------------------------- management
  await db.businessEntity.createMany({
    data: [
      { code: "TVG", name: "TechVerse Global" },
      { code: "TGH", name: "TG Housing" },
    ],
  });
  const income = ["rent", "project-sales", "training", "services", "other-income"];
  const expense = [
    "utilities",
    "internet",
    "repairs",
    "transport",
    "equipment",
    "staff-costs",
    "marketing",
    "other-expense",
  ];
  const label = (s: string) =>
    ({
      rent: "Rent",
      "project-sales": "Project/resource sales",
      "staff-costs": "Staff costs",
      "other-income": "Other income",
      "other-expense": "Other expense",
    })[s] ?? s[0]!.toUpperCase() + s.slice(1);
  await db.transactionCategory.createMany({
    data: [
      ...income.map((slug) => ({ slug, name: label(slug), direction: "INCOME" as const })),
      ...expense.map((slug) => ({ slug, name: label(slug), direction: "EXPENSE" as const })),
    ],
  });

  // Real open items from the spec, as planning tasks.
  const plan = await db.plan.create({
    data: {
      title: "Phase 1 launch readiness",
      priority: "HIGH",
      createdById: admins[0]!.id,
      status: "IN_PROGRESS",
    },
  });
  await db.task.createMany({
    data: [
      {
        planId: plan.id,
        title: "Choose the SMS provider for rent reminders",
        priority: "MEDIUM",
        status: "BACKLOG",
        createdById: admins[0]!.id,
      },
      {
        planId: plan.id,
        title: "Verify FedaPay / Kkiapay for automated payments",
        priority: "MEDIUM",
        status: "BACKLOG",
        createdById: admins[1]!.id,
      },
      {
        planId: plan.id,
        title: "Legal review: electronic signatures under Benin law",
        priority: "HIGH",
        status: "PLANNED",
        createdById: admins[2]!.id,
      },
      {
        planId: plan.id,
        title: "Test a database restore from backup",
        priority: "HIGH",
        status: "PLANNED",
        createdById: admins[3]!.id,
      },
    ],
  });

  // ---------------------------------------------------------------- techverse
  const departments = await Promise.all(
    [
      ["Computer Science", "Faculty of Science"],
      ["Electrical & Electronic Engineering", "Faculty of Engineering"],
      ["Accounting", "Faculty of Management Sciences"],
      ["Business Administration", "Faculty of Management Sciences"],
      ["Mass Communication", "Faculty of Arts"],
    ].map(([name, faculty]) => db.department.create({ data: { name: name!, faculty } })),
  );
  const categories = await Promise.all(
    [
      ["Project template", "project-template"],
      ["Source-code demonstration", "source-code"],
      ["Dataset", "dataset"],
      ["Documentation guide", "documentation"],
    ].map(([name, slug]) => db.projectCategory.create({ data: { name: name!, slug: slug! } })),
  );
  const projects: [string, number, number, "BSC" | "HND" | "MSC", string, string[]][] = [
    [
      "Hostel management system — reference implementation",
      0,
      1,
      "BSC",
      "15000",
      ["web", "php", "mysql"],
    ],
    [
      "Smart energy meter with SMS alerts — design notes",
      1,
      3,
      "BSC",
      "12000",
      ["iot", "arduino", "gsm"],
    ],
    ["Inventory & sales tracker for SMEs — template", 2, 0, "HND", "8000", ["excel", "accounting"]],
    ["Customer churn dataset (anonymised, synthetic)", 3, 2, "MSC", "10000", ["data", "ml"]],
    [
      "Writing a research methodology chapter — guide",
      4,
      3,
      "BSC",
      "5000",
      ["writing", "research"],
    ],
    [
      "Student attendance with QR codes — source demo",
      0,
      1,
      "BSC",
      "15000",
      ["mobile", "qr", "flutter"],
    ],
  ];
  for (const [i, [title, d, c, level, price, tags]] of projects.entries()) {
    await db.project.create({
      data: {
        code: `TV-PRJ-${String(i + 1).padStart(4, "0")}`,
        slug: title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, ""),
        title,
        description:
          "Learning resource for study and reference. Use it to understand the approach — not to submit as your own work.",
        departmentId: departments[d]!.id,
        categoryId: categories[c]!.id,
        level,
        tags,
        year: 2026,
        version: "1.0",
        price,
        status: "AVAILABLE",
        supportContact: "support@example.com",
      },
    });
  }
  await db.product.createMany({
    data: [
      {
        slug: "tg-housing",
        name: "TG Housing",
        description: "Property discovery and tenant services.",
        status: "IN_DEVELOPMENT",
        features: [],
        mediaKeys: [],
        sortOrder: 1,
        publication: "PUBLISHED",
      },
      {
        slug: "tg-management",
        name: "TG Management",
        description: "Internal operating system for TechVerse businesses.",
        status: "IN_DEVELOPMENT",
        features: [],
        mediaKeys: [],
        sortOrder: 2,
        publication: "PUBLISHED",
      },
      {
        slug: "tg-arena",
        name: "TG Arena",
        description: "Future TechVerse product.",
        status: "PLANNED",
        features: [],
        mediaKeys: [],
        sortOrder: 3,
        publication: "PUBLISHED",
      },
      {
        slug: "tg-secure",
        name: "TG Secure",
        description: "Future TechVerse product.",
        status: "PLANNED",
        features: [],
        mediaKeys: [],
        sortOrder: 4,
        publication: "PUBLISHED",
      },
      {
        slug: "tg-commerce",
        name: "TG Commerce",
        description: "Future TechVerse product.",
        status: "PLANNED",
        features: [],
        mediaKeys: [],
        sortOrder: 5,
        publication: "PUBLISHED",
      },
    ],
  });
  // Placeholder until the real WhatsApp community link is provided (kept unpublished).
  await db.communityLink.create({
    data: {
      label: "TechVerse WhatsApp community",
      url: "https://chat.whatsapp.com/REPLACE_WITH_REAL_INVITE",
      platform: "whatsapp",
      isPrimary: true,
      publication: "DRAFT",
    },
  });

  // ---------------------------------------------------------------- housing
  const agents = await Promise.all(
    [
      ["AGT-0001", "Codjo Immobilier (demo)", "+22901960000101"],
      ["AGT-0002", "Fidèle Ahanhanzo (demo)", "+22901960000102"],
      ["AGT-0003", "Lagos Road Homes (demo)", "+2348000000103"],
    ].map(([code, name, phone]) =>
      db.agent.create({
        data: {
          code: code!,
          name: name!,
          phone: phone!,
          notes: "Demo agent — internal notes never shown publicly.",
        },
      }),
    ),
  );

  const msa = await db.property.create({
    data: {
      code: "TGH-P-0001",
      slug: "mini-service-apartment-fidjrosse",
      title: "TG Mini Service Apartment",
      description: "TG Housing's own furnished rooms with shared services.",
      type: "SERVICE_APARTMENT",
      city: "Cotonou",
      area: "Fidjrossè",
      price: "60000",
      source: "DIRECT",
      verification: "VERIFIED",
      availability: "AVAILABLE",
      listingStatus: "PUBLISHED",
      isTgControlled: true,
      amenities: ["Wi-Fi", "Generator backup", "Water tank", "Security"],
      lastCheckedAt: new Date(),
      createdById: housingAdmin.id,
    },
  });
  const rooms = [];
  for (const [i, availability] of (["AVAILABLE", "OCCUPIED", "AVAILABLE"] as const).entries()) {
    rooms.push(
      await db.unit.create({
        data: {
          propertyId: msa.id,
          code: `MSA-R${i + 1}`,
          name: `Room ${i + 1}`,
          price: "60000",
          availability,
          amenities: ["Air conditioning", "Private bathroom"],
        },
      }),
    );
  }

  const listings: {
    title: string;
    type:
      "SELF_CONTAINED" | "ROOM_AND_PARLOUR" | "APARTMENT" | "HOUSE" | "LAND" | "COMPLETE_BUILDING";
    city: string;
    area: string;
    price: string;
    period?: string;
    bedrooms?: number;
    agent?: number;
  }[] = [
    {
      title: "Self-contained room near the beach road",
      type: "SELF_CONTAINED",
      city: "Cotonou",
      area: "Fidjrossè",
      price: "45000",
    },
    {
      title: "Room and parlour, quiet street",
      type: "ROOM_AND_PARLOUR",
      city: "Abomey-Calavi",
      area: "Zogbadjè",
      price: "35000",
      agent: 0,
    },
    {
      title: "3-bedroom apartment with parking",
      type: "APARTMENT",
      bedrooms: 3,
      city: "Cotonou",
      area: "Haie Vive",
      price: "350000",
      agent: 1,
    },
    {
      title: "2-bedroom apartment, first floor",
      type: "APARTMENT",
      bedrooms: 2,
      city: "Cotonou",
      area: "Cadjèhoun",
      price: "180000",
    },
    {
      title: "4-bedroom family house with courtyard",
      type: "HOUSE",
      bedrooms: 4,
      city: "Porto-Novo",
      area: "Ouando",
      price: "250000",
      agent: 1,
    },
    {
      title: "Plot of land (500 m²)",
      type: "LAND",
      city: "Ouidah",
      area: "Pahou",
      price: "9500000",
      period: "once",
      agent: 0,
    },
    {
      title: "Complete building, 6 flats",
      type: "COMPLETE_BUILDING",
      city: "Cotonou",
      area: "Akpakpa",
      price: "1200000",
      agent: 2,
    },
  ];
  const created = [];
  for (const [i, l] of listings.entries()) {
    const fromAgent = l.agent !== undefined;
    const p = await db.property.create({
      data: {
        code: `TGH-P-${String(i + 2).padStart(4, "0")}`,
        slug: `${l.title}-${l.area}`
          .toLowerCase()
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, ""),
        title: l.title,
        description: "Demo listing. Media is added when the property is filmed.",
        type: l.type,
        bedrooms: l.bedrooms,
        city: l.city,
        area: l.area,
        price: l.price,
        pricePeriod: l.period ?? "month",
        source: fromAgent ? "AGENT" : "DIRECT",
        verification: fromAgent ? "UNCONFIRMED" : "VERIFIED",
        availability: fromAgent ? "PENDING_VERIFICATION" : "AVAILABLE",
        listingStatus: "PUBLISHED",
        lastCheckedAt: fromAgent ? new Date(Date.now() - 9 * 86_400_000) : new Date(),
        createdById: housingAdmin.id,
        agentLinks: fromAgent ? { create: { agentId: agents[l.agent!]!.id } } : undefined,
      },
    });
    created.push(p);
  }

  // Tenancies: Room 2 of the MSA is occupied (spec §11 example).
  const tenants = [];
  for (const u of tenantUsers)
    tenants.push(
      await db.tenant.create({
        data: { userId: u.id, fullName: u.displayName, phone: u.phone!, email: u.email },
      }),
    );
  const room2 = rooms[1]!;
  await db.tenancy.create({
    data: {
      reference: "TGH-TEN-0001",
      tenantId: tenants[0]!.id,
      unitId: room2.id,
      startDate: new Date("2026-03-01"),
      rentAmount: "60000",
      dueDay: 1,
      nextDueDate: new Date("2027-01-01"),
      status: "ACTIVE",
      verifiedById: housingAdmin.id,
      verifiedAt: new Date("2026-03-01"),
    },
  });
  for (const room of rooms) {
    await db.unitQrCode.create({
      data: {
        unitId: room.id,
        token: crypto.randomUUID().replace(/-/g, ""),
        createdById: housingAdmin.id,
      },
    });
  }
  // An onboarding waiting for verification (QR flow) — not yet linked to a tenancy.
  await db.tenantOnboarding.create({
    data: {
      tenantId: tenants[1]!.id,
      unitId: rooms[2]!.id,
      formData: { occupation: "Student", emergencyContact: "+22901970000099" },
      status: "SUBMITTED",
    },
  });

  // A three-property request basket (spec §44 D).
  await db.propertyRequest.create({
    data: {
      reference: await nextReference(db, "TGH-REQ"),
      contactName: "Demo Customer",
      contactPhone: "+22901970000050",
      preferredContact: "WHATSAPP",
      notes: "Looking to move in January.",
      items: { create: [created[0]!, created[2]!, created[3]!].map((p) => ({ propertyId: p.id })) },
      history: { create: { toStatus: "SUBMITTED" } },
    },
  });

  // Events: one published, one awaiting approval.
  await db.housingEvent.create({
    data: {
      slug: "cotonou-tech-meetup-january",
      creatorId: creators[0]!.id,
      title: "Cotonou tech meetup (demo)",
      organizer: "TechVerse community",
      startsAt: new Date("2027-01-16T16:00:00Z"),
      country: "BJ",
      city: "Cotonou",
      venue: "To be announced",
      description: "Demo event for development.",
      status: "PUBLISHED",
      submittedAt: new Date(),
      reviewedById: housingAdmin.id,
      reviewedAt: new Date(),
      publishedAt: new Date(),
    },
  });
  await db.housingEvent.create({
    data: {
      slug: "lagos-founders-evening",
      creatorId: creators[2]!.id,
      title: "Founders evening (demo)",
      organizer: "Demo organiser",
      startsAt: new Date("2027-02-06T17:00:00Z"),
      country: "NG",
      city: "Lagos",
      venue: "To be announced",
      description: "Demo event awaiting admin approval.",
      status: "SUBMITTED",
      submittedAt: new Date(),
    },
  });

  console.log(
    `Seeded: ${admins.length} management admins, ${creators.length} event creators, ${tenants.length} tenants, ${projects.length} projects, ${listings.length + 1} properties.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
