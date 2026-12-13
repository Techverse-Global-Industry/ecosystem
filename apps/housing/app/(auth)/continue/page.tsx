import { redirect } from "next/navigation";
import { rememberLocaleIfUnset } from "@techverse/platform-auth";
import { getLocale } from "../../../i18n/server.ts";
import { db } from "../../../server/db.ts";
import { hasRole } from "@techverse/platform-auth";
import { APP, currentActor } from "../../../server/auth.ts";
import { safeNext } from "../../../server/safe-next.ts";

/** After sign-in: send each person to the area their role allows. */
export default async function Continue({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const actor = await currentActor();
  if (actor.kind !== "user") redirect("/sign-in");
  await rememberLocaleIfUnset(db, actor.userId, await getLocale());
  const sp = await searchParams;
  const n = safeNext(sp.next, "");
  const next = n && n !== "/continue" ? n : undefined;
  if (hasRole(actor, APP, "HOUSING_ADMIN")) redirect(next ?? "/admin");
  if (hasRole(actor, APP, "TENANT")) redirect(next ?? "/tenant");
  if (hasRole(actor, APP, "EVENT_CREATOR")) redirect(next ?? "/creator");
  redirect("/welcome");
}
