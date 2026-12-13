import { getT } from "../../../../../i18n/server.ts";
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
  fmt,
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

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.admin.editListing };
}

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
  const { t, locale } = await getT();
  const a = t.admin;
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <a href="/admin/listings" className="text-sm text-text-muted hover:text-text">
          {a.backListings}
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold">{p.title}</h1>
          <div className="flex gap-2">
            <VerificationBadge verified={p.verification === "VERIFIED"} locale={locale} />
            <StatusBadge status={p.listingStatus} />
          </div>
        </div>
        <p className="text-sm text-text-muted">
          {p.code} · {fmt(a.checked, { when: ago(p.lastCheckedAt, a) })} ·{" "}
          {p.listingStatus === "PUBLISHED" && (
            <a className="text-accent hover:underline" href={`/listings/${p.slug}`}>
              {a.publicPage}
            </a>
          )}
        </p>
        {saved && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
          >
            {a.saved}
          </p>
        )}
      </div>

      {p.units.length > 0 && (
        <section aria-labelledby="rooms">
          <h2 id="rooms" className="font-semibold">
            {a.rooms}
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
                      {fmt(a.tenant, { name: u.tenancies[0].tenant.fullName })}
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
                        {a.qrPoster}
                      </ButtonLink>
                    )}
                    <form action={issueQrAction.bind(null, u.id, p.id)}>
                      <Button
                        type="submit"
                        size="sm"
                        variant="ghost"
                        icon={<QrCode className="size-4" />}
                      >
                        {qr ? a.replaceQr : a.createQr}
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
          {a.confirmTitle}
        </h2>
        <p className="text-sm text-text-muted">
          {a.confirmLead} <strong>{a.verifiedWord}</strong>.
        </p>
        <ActionForm
          action={confirmListingAction}
          submit={a.confirmVerify}
          size="sm"
          className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
        >
          <input type="hidden" name="propertyId" value={p.id} />
          <Field label={a.result}>
            {({ id }) => (
              <Select id={id} name="result">
                <option value="AVAILABLE">{a.available}</option>
                <option value="UNAVAILABLE">{a.unavailable}</option>
              </Select>
            )}
          </Field>
          <Field label={a.notes}>
            {({ id }) => <Input id={id} name="notes" placeholder={a.notesPlaceholder} />}
          </Field>
        </ActionForm>
        {p.checks.length > 0 && (
          <ul className="mt-3 text-xs text-text-muted">
            {p.checks.map((c) => (
              <li key={c.id}>
                {dateTime(c.checkedAt, locale)} ·{" "}
                {c.result === "AVAILABLE" ? a.result_AVAILABLE : a.result_UNAVAILABLE}
                {c.agent && ` ${fmt(a.via, { name: c.agent.name })}`}
                {c.notes && ` · ${c.notes}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="media" className="rounded-2xl border border-border bg-surface p-4">
        <h2 id="media" className="font-semibold">
          {a.media}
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
          submit={a.add}
          size="sm"
          className="mt-3 grid gap-2 sm:grid-cols-[2fr_2fr_2fr_auto] sm:items-end"
        >
          <input type="hidden" name="propertyId" value={p.id} />
          <Field label={a.photo} hint={a.photoHint}>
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
          <Field label={a.streamId} hint={a.streamHint}>
            {({ id }) => <Input id={id} name="streamId" />}
          </Field>
          <Field label={a.caption}>{({ id }) => <Input id={id} name="caption" />}</Field>
        </ActionForm>
      </section>

      <section aria-labelledby="details">
        <h2 id="details" className="mb-4 font-semibold">
          {a.details}
        </h2>
        <ListingForm
          listing={p}
          agents={agents.filter((a) => a.isActive || p.agentLinks.some((l) => l.agentId === a.id))}
        />
      </section>
    </div>
  );
}
