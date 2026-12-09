import type { Metadata } from "next";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { RequestForm } from "../../../components/listings/request-form.tsx";

export const metadata: Metadata = { title: "Your request" };

export default async function RequestPage() {
  const actor = await currentActor();
  const me =
    actor.kind === "user"
      ? await db.user.findUnique({
          where: { id: actor.userId },
          select: { displayName: true, email: true },
        })
      : null;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
        <h1 className="font-display text-display-sm font-bold tracking-tight">Your request</h1>
        <p className="mt-2 text-text-muted">
          One request for several homes. We check each property’s availability, including with its
          source agent, and contact you with the options.
        </p>
        <div className="mt-8">
          <RequestForm defaultName={me?.displayName} defaultEmail={me?.email} />
        </div>
      </div>
    </main>
  );
}
