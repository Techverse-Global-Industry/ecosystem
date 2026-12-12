"use server";
import { revalidatePath } from "next/cache";
import { addStaff, createStaffSetupLink, removeStaff } from "@techverse/domain-staff";
import type { TeamState } from "@techverse/ui";
import { APP, currentActor } from "../auth.ts";
import { db } from "../db.ts";
import { env } from "../env.ts";
const PATH = "/team";
const linkOpts = { app: APP, db, secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL };
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function toTeamState(e: unknown): TeamState {
  if (e && typeof e === "object" && "issues" in e) {
    const issues = (e as { issues: { path: (string | number)[]; message: string }[] }).issues;
    return {
      fieldErrors: Object.fromEntries(issues.map((i) => [String(i.path[0] ?? "form"), i.message])),
    };
  }
  if (e instanceof Error && ["StaffError", "ForbiddenError", "EventError"].includes(e.name))
    return { error: e.message };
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
      ok: "Added.",
      link: { url: link.url, name: str(f, "displayName"), expiresAt: link.expiresAt.toISOString() },
    };
  } catch (e) {
    return toTeamState(e);
  }
}

export async function staffLinkAction(_s: TeamState, f: FormData): Promise<TeamState> {
  const actor = await currentActor();
  try {
    const userId = str(f, "userId");
    const user = await db.user.findUnique({ where: { id: userId }, select: { displayName: true } });
    const link = await createStaffSetupLink(linkOpts, actor, userId);
    return {
      ok: "Link ready.",
      link: {
        url: link.url,
        name: user?.displayName ?? "",
        expiresAt: link.expiresAt.toISOString(),
      },
    };
  } catch (e) {
    return toTeamState(e);
  }
}

export async function removeStaffAction(_s: TeamState, f: FormData): Promise<TeamState> {
  try {
    await removeStaff(db, await currentActor(), APP, str(f, "membershipId"));
  } catch (e) {
    return toTeamState(e);
  }
  revalidatePath(PATH);
  return { ok: "Removed." };
}
