import { redirect } from "next/navigation";
import { rememberLocaleIfUnset } from "@techverse/platform-auth";
import { getLocale } from "../../../i18n/server.ts";
import { db } from "../../../server/db.ts";
import { currentActor } from "../../../server/auth.ts";
import { safeNext } from "../../../server/safe-next.ts";

/** After sign-in: TG Management has one role, so go to the requested page or the overview. */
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
  redirect(n && n !== "/continue" ? n : "/");
}
