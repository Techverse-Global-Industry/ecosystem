/** Staff access: add, remove, list, and one-time set-password links (D-066). */
import type { AppKey, AppRole, Db, Tx } from "@techverse/platform-db";
import { writeAudit } from "@techverse/platform-audit";
import { createAppAuth, ensure, ROLES_REQUIRING_2FA, type Actor } from "@techverse/platform-auth";
import {
  AddStaffInput,
  SETUP_LINK_TTL_SECONDS,
  STAFF_MANAGER,
  STAFF_ROLES,
  StaffError,
} from "./model.ts";
import { canManageStaff } from "./policies.ts";

const me = (a: Actor) => a as Extract<Actor, { kind: "user" }>;
const isStaffRole = (app: AppKey, role: string): role is AppRole =>
  (STAFF_ROLES[app] as readonly string[]).includes(role);

export async function listStaff(db: Db, actor: Actor, app: AppKey) {
  ensure(canManageStaff(actor, app));
  const rows = await db.roleMembership.findMany({
    where: { app, revokedAt: null, role: { in: [...STAFF_ROLES[app]] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    include: {
      user: {
        select: {
          id: true,
          email: true,
          displayName: true,
          twoFactorEnabled: true,
          accounts: { select: { providerId: true, password: true } },
        },
      },
    },
  });
  return rows.map((m) => ({
    membershipId: m.id,
    userId: m.userId,
    role: m.role,
    since: m.createdAt,
    email: m.user.email,
    displayName: m.user.displayName,
    twoFactorEnabled: m.user.twoFactorEnabled,
    /** False until they've used their set-password link (or signed in with Google). */
    hasSignedUp: m.user.accounts.some((a) => a.providerId !== "credential" || Boolean(a.password)),
    isMe: m.userId === me(actor).userId,
  }));
}

/**
 * Give someone a staff role in this app. Creates their account if the email is new;
 * an existing account (a customer, say) just gains the role. `onGranted` runs in the
 * same transaction for role-specific records (an event creator profile, an admin profile).
 */
export async function addStaff(
  db: Db,
  actor: Actor,
  app: AppKey,
  raw: AddStaffInput,
  onGranted?: (
    tx: Tx,
    granted: { userId: string; role: AppRole; displayName: string },
  ) => Promise<void>,
) {
  ensure(canManageStaff(actor, app));
  const input = AddStaffInput.parse(raw);
  if (!isStaffRole(app, input.role))
    throw new StaffError("INVALID_ROLE", "That role can't be given here.");
  const role = input.role;
  return db.$transaction(async (tx) => {
    let user = await tx.user.findUnique({ where: { email: input.email } });
    const created = !user;
    user ??= await tx.user.create({
      data: { email: input.email, displayName: input.displayName },
    });
    const existing = await tx.roleMembership.findUnique({
      where: { userId_app_role: { userId: user.id, app, role } },
    });
    if (existing && !existing.revokedAt)
      throw new StaffError("ALREADY_STAFF", `${user.email} already has this role.`);
    await tx.roleMembership.upsert({
      where: { userId_app_role: { userId: user.id, app, role } },
      create: { userId: user.id, app, role, grantedBy: me(actor).userId },
      update: { revokedAt: null, grantedBy: me(actor).userId },
    });
    // An admin role needs a session that passed 2FA: end any existing (e.g. Google) sessions.
    if (ROLES_REQUIRING_2FA.includes(role))
      await tx.session.deleteMany({ where: { userId: user.id, app } });
    await onGranted?.(tx, { userId: user.id, role, displayName: user.displayName });
    await writeAudit(tx, {
      app,
      actor,
      action: "staff.added",
      targetType: "User",
      targetId: user.id,
      after: { email: user.email, role, newAccount: created },
    });
    return { userId: user.id, email: user.email, created };
  });
}

/**
 * Take a staff role away. You can't remove yourself, and the last admin can't be
 * removed, so an app is never left with nobody able to manage it. Their sessions
 * in this app end at once.
 */
export async function removeStaff(db: Db, actor: Actor, app: AppKey, membershipId: string) {
  ensure(canManageStaff(actor, app));
  return db.$transaction(async (tx) => {
    const m = await tx.roleMembership.findUnique({
      where: { id: membershipId },
      include: { user: { select: { email: true } } },
    });
    if (!m || m.app !== app || m.revokedAt || !isStaffRole(app, m.role))
      throw new StaffError("NOT_FOUND", "That person isn't on the team.");
    if (m.userId === me(actor).userId)
      throw new StaffError("SELF", "You can't remove yourself. Ask another admin.");
    if (m.role === STAFF_MANAGER[app]) {
      const admins = await tx.roleMembership.count({
        where: { app, role: m.role, revokedAt: null },
      });
      if (admins <= 1) throw new StaffError("LAST_ADMIN", "The last admin can't be removed.");
    }
    await tx.roleMembership.update({ where: { id: m.id }, data: { revokedAt: new Date() } });
    await tx.session.deleteMany({ where: { userId: m.userId, app } });
    await writeAudit(tx, {
      app,
      actor,
      action: "staff.removed",
      targetType: "User",
      targetId: m.userId,
      before: { email: m.user.email, role: m.role },
    });
  });
}

export interface SetupLinkOptions {
  app: AppKey;
  db: Db;
  secret: string;
  /** This app's public origin: the link opens its reset-password page. */
  baseURL: string;
}

/**
 * A one-time link that lets a staff member set (or reset) their password. There's no
 * email service yet (D-029), so the admin forwards it themselves. Two-factor stays on:
 * a new password alone never opens an admin account. Only for staff of this app.
 */
export async function createStaffSetupLink(
  opts: SetupLinkOptions,
  actor: Actor,
  userId: string,
): Promise<{ url: string; expiresAt: Date }> {
  ensure(canManageStaff(actor, opts.app));
  const user = await opts.db.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      memberships: { where: { app: opts.app, revokedAt: null }, select: { role: true } },
    },
  });
  if (!user || !user.memberships.some((m) => isStaffRole(opts.app, m.role)))
    throw new StaffError("NOT_STAFF", "Links can only be made for staff of this app.");
  const url = await issueSetPasswordLink(opts, user.email);
  await writeAudit(opts.db, {
    app: opts.app,
    actor,
    action: "staff.setup_link_issued",
    targetType: "User",
    targetId: userId,
    after: { email: user.email },
  });
  return { url, expiresAt: new Date(Date.now() + SETUP_LINK_TTL_SECONDS * 1000) };
}

/** Low-level: mint a set-password link through Better Auth. No policy check — callers check. */
export async function issueSetPasswordLink(
  opts: Omit<SetupLinkOptions, "db"> & { db: Db },
  email: string,
): Promise<string> {
  let url: string | null = null;
  const auth = createAppAuth({
    app: opts.app,
    db: opts.db,
    secret: opts.secret,
    baseURL: opts.baseURL,
    disableRateLimit: true,
    resetTokenTtlSeconds: SETUP_LINK_TTL_SECONDS,
    sendPasswordReset: async (d) => {
      url = d.url;
    },
  });
  await auth.api.requestPasswordReset({
    body: { email, redirectTo: `${opts.baseURL.replace(/\/$/, "")}/reset-password` },
  });
  if (!url) throw new StaffError("LINK_FAILED", "Couldn't create a link. Try again.");
  return url;
}
