import { redirect } from "next/navigation";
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
  const sp = await searchParams;
  const n = safeNext(sp.next, "");
  redirect(n && n !== "/continue" ? n : "/");
}
