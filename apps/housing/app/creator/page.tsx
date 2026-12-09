import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink, EmptyState, StatusBadge } from "@techverse/ui";
import { listMyEvents } from "@techverse/domain-events";
import { db } from "../../server/db.ts";
import { dateTime } from "../../server/format.ts";
import { requirePageRole } from "../../server/guard.ts";
import { SiteHeader } from "../../components/site/header.tsx";
import { SignOutButton } from "../../components/auth/sign-out-button.tsx";

export const metadata: Metadata = { title: "My events" };

/** Event creators: events only — no access to tenants or finance (spec §9). */
export default async function CreatorHome() {
  const actor = await requirePageRole(["EVENT_CREATOR"], "/creator");
  const events = await listMyEvents(db, actor);
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">My events</h1>
            <p className="text-sm text-text-muted">
              Drafts are private. Submitted events are reviewed by TG Housing before they’re
              published.
            </p>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/creator/events/new" icon={<Plus className="size-4" />}>
              New event
            </ButtonLink>
            <SignOutButton />
          </div>
        </div>
        {events.length ? (
          <ul className="mt-8 space-y-3">
            {events.map((e) => (
              <li key={e.id}>
                <a
                  href={`/creator/events/${e.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 hover:border-border-strong"
                >
                  <span>
                    <span className="block font-semibold">{e.title}</span>
                    <span className="text-sm text-text-muted">
                      {dateTime(e.startsAt)} · {e.city}
                    </span>
                  </span>
                  <StatusBadge status={e.status} />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-8"
            title="No events yet"
            description="Create a draft, then submit it for approval."
          />
        )}
      </div>
    </main>
  );
}
