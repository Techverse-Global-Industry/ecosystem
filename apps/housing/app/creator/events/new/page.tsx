import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { requirePageRole } from "../../../../server/guard.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { EventForm } from "../../../../components/event-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.creator.newEvent };
}

export default async function NewEvent() {
  await requirePageRole(["EVENT_CREATOR"], "/creator/events/new");
  const c = (await getT()).t.creator;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <a href="/creator" className="text-sm text-text-muted hover:text-text">
          {c.back}
        </a>
        <h1 className="mt-3 font-display text-2xl font-bold">{c.newEvent}</h1>
        <div className="mt-6">
          <EventForm event={null} />
        </div>
      </div>
    </main>
  );
}
