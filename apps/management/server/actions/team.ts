"use server";
import { revalidatePath } from "next/cache";
import { addStaff, createStaffSetupLink, removeStaff } from "@techverse/domain-staff";
import { UI_TEXT, fmt, type TeamState } from "@techverse/ui";
import { getT } from "../../i18n/server.ts";
import { APP, currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { env } from "../env.ts";
const PATH = "/team";
const linkOpts = { app: APP, db, secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const uiText = async () => UI_TEXT[(await getT()).locale];

async function toTeamState(e: unknown): Promise<TeamState> {
  const ui = await uiText();
  if (e && typeof e === "object" && "issues" in e) {
    const issues = (e as { issues: { path: (string | number)[]; message: string }[] }).issues;
    return {
      fieldErrors: Object.fromEntries(issues.map((i) => [String(i.path[0] ?? "form"), i.message])),
    };
  }
  if (e instanceof Error && ["StaffError", "ForbiddenError", "EventError"].includes(e.name)) {
    const code = (e as { code?: string }).code;
    const byCode: Record<string, string> = {
      ALREADY_STAFF: fmt(ui.teamErrAlready, { email: e.message.split(" ")[0] ?? "" }),
      SELF: ui.teamErrSelf,
      LAST_ADMIN: ui.teamErrLast,
      NOT_FOUND: ui.teamErrNotFound,
      INVALID_ROLE: ui.teamErrRole,
      NOT_STAFF: ui.teamErrNotStaff,
      LIMIT_REACHED: ui.teamErrCreators,
    };
    return { error: (code && byCode[code]) || e.message };
  }
  throw e;
}

export async function addStaffAction(_s: TeamState, f: FormData): Promise<TeamState> {
  const actor = await currentActor();
  try {
    const added = await addStaff(
      db,
      actor,
      APP,
      { email: str(f, "email"), displayName: str(f, "displayName"), role: str(f, "role") },
      async (tx, g) => {
        await tx.adminProfile.upsert({
          where: { userId: g.userId },
          create: { userId: g.userId, fullName: g.displayName },
          update: {},
        });
      },
    );
    const link = await createStaffSetupLink(linkOpts, actor, added.userId);
    revalidatePath(PATH);
    return {
      ok: (await uiText()).teamAdded,
      link: { url: link.url, name: str(f, "displayName"), expiresAt: link.expiresAt.toISOString() },
    };
  } catch (e) {
    return await toTeamState(e);
  }
}

export async function staffLinkAction(_s: TeamState, f: FormData): Promise<TeamState> {
  const actor = await currentActor();
  try {
    const userId = str(f, "userId");
    const user = await db.user.findUnique({ where: { id: userId }, select: { displayName: true } });
    const link = await createStaffSetupLink(linkOpts, actor, userId);
    return {
      ok: (await uiText()).teamLinkReady,
      link: {
        url: link.url,
        name: user?.displayName ?? "",
        expiresAt: link.expiresAt.toISOString(),
      },
    };
  } catch (e) {
    return await toTeamState(e);
  }
}

export async function removeStaffAction(_s: TeamState, f: FormData): Promise<TeamState> {
  try {
    await removeStaff(db, await currentActor(), APP, str(f, "membershipId"));
  } catch (e) {
    return await toTeamState(e);
  }
  revalidatePath(PATH);
  return { ok: (await uiText()).teamRemoved };
}
