/**
 * One-time production setup (D-066). Run once against a fresh, migrated database:
 *
 *   BOOTSTRAP_DATABASE_URL=… pnpm --filter @techverse/worker bootstrap \
 *     --email first.admin@example.com --name "First Admin" \
 *     --management-url https://manage.techverseglobal.com \
 *     --whatsapp https://chat.whatsapp.com/…
 *
 * It creates the businesses and ledger categories the payment sync needs, the
 * WhatsApp community link, and the FIRST admin (TG Management + TG Housing +
 * TechVerse content admin), then prints their one-time set-password link. Every
 * other person is added by an admin from the Team pages. Safe to re-run: it never
 * creates a second "first admin" and never duplicates anything.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createDb, type AppKey, type AppRole, type Db } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { systemActor } from "@techverse/platform-auth";
import { issueSetPasswordLink, SETUP_LINK_TTL_SECONDS } from "@techverse/domain-staff";

export const BUSINESSES = [
  { code: "TVG", name: "TechVerse Global" },
  { code: "TGH", name: "TG Housing" },
] as const;

/** Starting categories; admins rename, add or deactivate them on the Businesses page. */
export const CATEGORIES = [
  { slug: "rent", name: "Rent", direction: "INCOME" },
  { slug: "project-sales", name: "Project/resource sales", direction: "INCOME" },
  { slug: "training", name: "Training", direction: "INCOME" },
  { slug: "services", name: "Services", direction: "INCOME" },
  { slug: "other-income", name: "Other income", direction: "INCOME" },
  { slug: "utilities", name: "Utilities", direction: "EXPENSE" },
  { slug: "internet", name: "Internet", direction: "EXPENSE" },
  { slug: "repairs", name: "Repairs & maintenance", direction: "EXPENSE" },
  { slug: "transport", name: "Transport", direction: "EXPENSE" },
  { slug: "equipment", name: "Equipment", direction: "EXPENSE" },
  { slug: "staff-costs", name: "Staff costs", direction: "EXPENSE" },
  { slug: "marketing", name: "Marketing", direction: "EXPENSE" },
  { slug: "other-expense", name: "Other expense", direction: "EXPENSE" },
] as const;

/** The first admin gets every admin role; admins are equal, there's no super admin. */
const FIRST_ADMIN_ROLES: [AppKey, AppRole][] = [
  ["MANAGEMENT", "MANAGEMENT_ADMIN"],
  ["HOUSING", "HOUSING_ADMIN"],
  ["TECHVERSE", "CONTENT_ADMIN"],
];

export interface BootstrapOptions {
  email: string;
  name: string;
  whatsapp?: string;
}

export async function bootstrap(db: Db, opts: BootstrapOptions) {
  const email = opts.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`Not an email address: ${email}`);
  if (opts.name.trim().length < 2) throw new Error("Give the admin's name with --name");
  if (opts.whatsapp && !/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(opts.whatsapp))
    throw new Error("--whatsapp must be a https://chat.whatsapp.com/… invite link");
  const actor = systemActor("bootstrap");

  return db.$transaction(
    async (tx) => {
      for (const b of BUSINESSES)
        await tx.businessEntity.upsert({ where: { code: b.code }, create: b, update: {} });
      for (const c of CATEGORIES)
        await tx.transactionCategory.upsert({ where: { slug: c.slug }, create: c, update: {} });

      if (opts.whatsapp && !(await tx.communityLink.findFirst({ where: { url: opts.whatsapp } }))) {
        await tx.communityLink.updateMany({
          where: { isPrimary: true },
          data: { isPrimary: false },
        });
        await tx.communityLink.create({
          data: {
            label: "TechVerse WhatsApp community",
            url: opts.whatsapp,
            platform: "whatsapp",
            isPrimary: true,
            publication: "PUBLISHED",
          },
        });
      }

      const others = await tx.roleMembership.count({
        where: {
          app: "MANAGEMENT",
          role: "MANAGEMENT_ADMIN",
          revokedAt: null,
          user: { email: { not: email } },
        },
      });
      if (others > 0)
        throw new Error(
          "TG Management already has admins. Add people from the Team page instead of bootstrapping.",
        );

      const user =
        (await tx.user.findUnique({ where: { email } })) ??
        (await tx.user.create({ data: { email, displayName: opts.name.trim() } }));
      for (const [app, role] of FIRST_ADMIN_ROLES)
        await tx.roleMembership.upsert({
          where: { userId_app_role: { userId: user.id, app, role } },
          create: { userId: user.id, app, role },
          update: { revokedAt: null },
        });
      await tx.adminProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, fullName: user.displayName },
        update: {},
      });
      await writeAudit(tx, {
        app: "MANAGEMENT",
        actor,
        action: "staff.bootstrapped",
        targetType: "User",
        targetId: user.id,
        after: { email, roles: FIRST_ADMIN_ROLES.map(([a, r]) => `${a}:${r}`) },
      });
      return user;
      // About 30 small writes; from outside the database's region each is a round trip,
      // so Prisma's 5-second default is too short. Still one all-or-nothing transaction.
    },
    { timeout: 120_000, maxWait: 20_000 },
  );
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      whatsapp: { type: "string" },
      "management-url": { type: "string" },
    },
  });
  const url = process.env.BOOTSTRAP_DATABASE_URL ?? process.env.DATABASE_URL;
  const managementUrl = values["management-url"] ?? process.env.MANAGEMENT_URL;
  if (!url || !values.email || !values.name || !managementUrl) {
    console.error(
      "Usage: BOOTSTRAP_DATABASE_URL=… pnpm --filter @techverse/worker bootstrap --email … --name … --management-url https://… [--whatsapp https://chat.whatsapp.com/…]",
    );
    process.exit(2);
  }
  const db = createDb(url);
  try {
    const user = await bootstrap(db, {
      email: values.email,
      name: values.name,
      whatsapp: values.whatsapp,
    });
    const link = await issueSetPasswordLink(
      {
        app: "MANAGEMENT",
        db,
        // The link's token lives in the database; this secret only signs cookies, which aren't used here.
        secret: process.env.BETTER_AUTH_SECRET ?? randomBytes(32).toString("hex"),
        baseURL: managementUrl,
      },
      user.email,
    );
    console.log(`\nReady. ${user.displayName} <${user.email}> is an admin of all three apps.`);
    console.log(
      `Send them this one-time link (valid ${SETUP_LINK_TTL_SECONDS / 3600} hours):\n\n  ${link}\n`,
    );
    console.log("They set a password, then turn on two-factor at their first sign-in.");
  } finally {
    await db.$disconnect();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
