import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BedDouble, Printer, QrCode, Video } from "lucide-react";
import {
  Button,
  ButtonLink,
  Field,
  Input,
  Select,
  StatusBadge,
  VerificationBadge,
} from "@techverse/ui";
import { getListingForAdmin, listAgents } from "@techverse/domain-property";
import { db } from "../../../../../server/db.ts";
import { ago, dateTime } from "../../../../../server/format.ts";
import { requirePageRole } from "../../../../../server/guard.ts";
import {
  addMediaAction,
  confirmListingAction,
  issueQrAction,
} from "../../../../../server/actions/admin.ts";
import { ActionForm } from "../../../../../components/action-form.tsx";
import { ListingForm } from "../../../../../components/admin/listing-form.tsx";
import { RoomSwitch } from "../../../../../components/admin/room-switch.tsx";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListing({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const actor = await requirePageRole(["HOUSING_ADMIN"], `/admin/listings/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [p, agents] = await Promise.all([getListingForAdmin(db, actor, id), listAgents(db, actor)]);
  if (!p) notFound();
  const saved = (await searchParams).saved;
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <a href="/admin/listings" className="text-sm text-text-muted hover:text-text">
          ← Listings
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">{p.title}</h1>
          <div className="flex gap-2">
            <VerificationBadge verified={p.verification === "VERIFIED"} />
            <StatusBadge status={p.listingStatus} />
          </div>
        </div>
        <p className="text-sm text-text-muted">
          {p.code} · checked {ago(p.lastCheckedAt)} ·{" "}
          {p.listingStatus === "PUBLISHED" && (
            <a className="text-accent hover:underline" href={`/listings/${p.slug}`}>
              public page
            </a>
          )}
        </p>
        {saved && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            Saved.
          </p>
        )}
      </div>

      {p.units.length > 0 && (
        <section aria-labelledby="rooms">
          <h2 id="rooms" className="font-semibold">
            Rooms
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-3">
            {p.units.map((u) => {
              const qr = u.qrCodes[0];
              return (
                <li
                  key={u.id}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-semibold">
                      <BedDouble className="size-4 text-accent" />
                      {u.name}
                    </span>
                    <span className="font-mono text-2xs text-text-subtle">{u.code}</span>
                  </div>
                  <RoomSwitch unitId={u.id} propertyId={p.id} current={u.availability} />
                  {u.tenancies[0] && (
                    <p className="text-xs text-text-muted">
                      Tenant: {u.tenancies[0].tenant.fullName}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {qr && (
                      <ButtonLink
                        href={`/admin/qr/${u.id}`}
                        target="_blank"
                        size="sm"
                        variant="secondary"
                        icon={<Printer className="size-4" />}
                      >
                        QR poster
                      </ButtonLink>
                    )}
                    <form action={issueQrAction.bind(null, u.id, p.id)}>
                      <Button
                        type="submit"
                        size="sm"
                        variant="ghost"
                        icon={<QrCode className="size-4" />}
                      >
                        {qr ? "Replace QR" : "Create QR"}
                      </Button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="verify" className="rounded-2xl border border-border bg-surface p-4">
        <h2 id="verify" className="font-semibold">
          Confirm availability yourself
        </h2>
        <p className="text-sm text-text-muted">
          Use when TG Housing has checked directly (visit or own access). This marks the listing{" "}
          <strong>Verified</strong>.
        </p>
        <ActionForm
          action={confirmListingAction}
          submit="Confirm & verify"
          size="sm"
          className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
        >
          <input type="hidden" name="propertyId" value={p.id} />
          <Field label="Result">
            {({ id }) => (
              <Select id={id} name="result">
                <option value="AVAILABLE">Available</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </Select>
            )}
          </Field>
          <Field label="Notes">
            {({ id }) => <Input id={id} name="notes" placeholder="e.g. visited 9 Dec" />}
          </Field>
        </ActionForm>
        {p.checks.length > 0 && (
          <ul className="mt-3 text-xs text-text-muted">
            {p.checks.map((c) => (
              <li key={c.id}>
                {dateTime(c.checkedAt)} · {c.result.toLowerCase()}
                {c.agent && ` via ${c.agent.name}`}
                {c.notes && ` · ${c.notes}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="media" className="rounded-2xl border border-border bg-surface p-4">
        <h2 id="media" className="font-semibold">
          Photos & video
        </h2>
        {p.media.length > 0 && (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {p.media.map((m) => (
              <li
                key={m.id}
                className="relative aspect-square overflow-hidden rounded-lg bg-surface-2"
              >
                {m.kind === "PHOTO" && m.storageKey ? (
                  <Image
                    src={`/media/${m.storageKey}`}
                    alt={m.caption ?? ""}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                ) : (
                  <span className="grid h-full place-items-center text-xs text-text-muted">
                    <Video className="size-5" />
                    {m.streamId?.slice(0, 8)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        <ActionForm
          action={addMediaAction}
          submit="Add"
          size="sm"
          className="mt-3 grid gap-2 sm:grid-cols-[2fr_2fr_2fr_auto] sm:items-end"
        >
          <input type="hidden" name="propertyId" value={p.id} />
          <Field label="Photo" hint="JPG, PNG or WebP up to 8 MB">
            {({ id }) => (
              <input
                id={id}
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="block w-full text-sm file:mr-2 file:h-11 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3"
              />
            )}
          </Field>
          <Field label="…or stream video ID" hint="From Cloudflare Stream (D-045)">
            {({ id }) => <Input id={id} name="streamId" />}
          </Field>
          <Field label="Caption">{({ id }) => <Input id={id} name="caption" />}</Field>
        </ActionForm>
      </section>

      <section aria-labelledby="details">
        <h2 id="details" className="mb-4 font-semibold">
          Details
        </h2>
        <ListingForm
          listing={p}
          agents={agents.filter((a) => a.isActive || p.agentLinks.some((l) => l.agentId === a.id))}
        />
      </section>
    </div>
  );
}
