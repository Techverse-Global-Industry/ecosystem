import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Send } from "lucide-react";
import { Button, StatusBadge } from "@techverse/ui";
import { getEventForEditing } from "@techverse/domain-events";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { submitEventAction } from "../../../../server/actions/creator.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { EventForm } from "../../../../components/event-form.tsx";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEvent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; submitted?: string }>;
}) {
  const { id } = await params;
  const actor = await requirePageRole(["EVENT_CREATOR"], `/creator/events/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const view = await getEventForEditing(db, actor, id);
  if (!view) notFound();
  const sp = await searchParams;
  const e = view.event;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <a href="/creator" className="text-sm text-text-muted hover:text-text">
          ← My events
        </a>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">{e.title}</h1>
          <StatusBadge status={e.status} />
        </div>
        {sp.saved && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            Draft saved.
          </p>
        )}
        {sp.submitted && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            Submitted for approval.
          </p>
        )}
        {e.status === "REJECTED" && (
          <p className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            Not approved: {e.rejectionReason}. Edit and submit again.
          </p>
        )}
        {view.canSubmit && (
          <form
            action={submitEventAction.bind(null, e.id)}
            className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 p-4"
          >
            <p className="text-sm text-text-muted">Ready? A TG Housing admin will review it.</p>
            <Button type="submit" icon={<Send className="size-4" />}>
              Submit for approval
            </Button>
          </form>
        )}
        <div className="mt-8">
          {view.canEdit ? (
            <EventForm event={e} />
          ) : (
            <p className="text-sm text-text-muted">
              This event is {e.status.toLowerCase()} and can’t be edited.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
