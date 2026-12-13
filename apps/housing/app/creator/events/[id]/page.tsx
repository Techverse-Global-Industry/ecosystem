import { getT } from "../../../../i18n/server.ts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Send } from "lucide-react";
import { Button, StatusBadge, fmt } from "@techverse/ui";
import { getEventForEditing } from "@techverse/domain-events";
import { db } from "../../../../server/db.ts";
import { requirePageRole } from "../../../../server/guard.ts";
import { submitEventAction } from "../../../../server/actions/creator.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { EventForm } from "../../../../components/event-form.tsx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.creator.edit };
}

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
  const c = (await getT()).t.creator;
  const e = view.event;
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <a href="/creator" className="text-sm text-text-muted hover:text-text">
          {c.back}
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
            {c.draftSaved}
          </p>
        )}
        {sp.submitted && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            {c.submitted}
          </p>
        )}
        {e.status === "REJECTED" && (
          <p className="mt-4 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {fmt(c.notApproved, { reason: e.rejectionReason ?? "" })}
          </p>
        )}
        {view.canSubmit && (
          <form
            action={submitEventAction.bind(null, e.id)}
            className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 p-4"
          >
            <p className="text-sm text-text-muted">{c.ready}</p>
            <Button type="submit" icon={<Send className="size-4" />}>
              {c.submit}
            </Button>
          </form>
        )}
        <div className="mt-8">
          {view.canEdit ? (
            <EventForm event={e} />
          ) : (
            <p className="text-sm text-text-muted">{c.locked}</p>
          )}
        </div>
      </div>
    </main>
  );
}
