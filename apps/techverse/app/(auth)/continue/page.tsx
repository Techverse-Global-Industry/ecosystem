import { redirect } from "next/navigation";
import { currentActor } from "../../../server/auth.ts";
import { safeNext } from "../../../server/safe-next.ts";

/** After sign-in: send each person to the area their role allows. */
export default async function Continue({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const actor = await currentActor();
  if (actor.kind !== "user") redirect("/sign-in");
  const sp = await searchParams;
  const n = safeNext(sp.next, "");
  const next = n && n !== "/continue" ? n : undefined;
  redirect(next ?? "/account");
}
