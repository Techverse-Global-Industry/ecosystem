import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";
import { SiteHeader } from "../../../components/site/header.tsx";
import { RequestForm } from "../../../components/listings/request-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.request.title };
}

export default async function RequestPage() {
  const [actor, { t }] = await Promise.all([currentActor(), getT()]);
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
        <h1 className="font-display text-display-sm font-bold tracking-tight">{t.request.title}</h1>
        <p className="mt-2 text-text-muted">{t.request.lead}</p>
        <div className="mt-8">
          <RequestForm defaultName={me?.displayName} defaultEmail={me?.email} />
        </div>
      </div>
    </main>
  );
}
