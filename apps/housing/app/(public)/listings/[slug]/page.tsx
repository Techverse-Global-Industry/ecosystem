import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BedDouble, Check, Clock, MapPin } from "lucide-react";
import { StatusBadge, VerificationBadge } from "@techverse/ui";
import { getListing, publicAvailability } from "@techverse/domain-property";
import { getT } from "../../../../i18n/server.ts";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { fcfa, streamUrls } from "../../../../server/format.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { BasketToggle } from "../../../../components/listings/basket.tsx";
import { ListingPlaceholder } from "../../../../components/design/listing-placeholder.tsx";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await getListing(db, { kind: "public" }, (await params).slug);
  return { title: l ? `${l.title} · ${l.area}` : (await getT()).t.listings.notFound };
}

export default async function ListingPage({ params }: Props) {
  const [{ t, locale }, actor] = await Promise.all([getT(), currentActor()]);
  const m = t.listings;
  const l = await getListing(db, actor, (await params).slug);
  if (!l) notFound();
  const photos = l.media.filter((m) => m.kind === "PHOTO" && m.storageKey);
  const video = l.media.find((m) => m.kind === "VIDEO" && m.streamId);
  const stream = streamUrls(video?.streamId ?? null);
  const avail = publicAvailability(l.availability, l.source, l.verification);
  const per = (p: string) => t.period[p] ?? "";
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <nav aria-label={m.breadcrumb} className="text-sm text-text-muted">
          <a href="/listings" className="hover:text-text">
            {m.title}
          </a>{" "}
          / {t.types[l.type] ?? l.type}
        </nav>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-surface-2">
              {stream ? (
                <video
                  className="h-full w-full object-cover"
                  controls
                  playsInline
                  preload="none"
                  poster={stream.poster}
                >
                  <source src={stream.src} type={stream.type} />
                </video>
              ) : photos[0]?.storageKey ? (
                <Image
                  src={`/media/${photos[0].storageKey}`}
                  alt={photos[0].caption ?? l.title}
                  fill
                  priority
                  sizes="(min-width:1024px) 60vw, 100vw"
                  className="object-cover"
                />
              ) : (
                <ListingPlaceholder seed={l.code} label={video ? m.videoSoon : m.photosSoon} />
              )}
              <div className="absolute top-4 left-4">
                <VerificationBadge
                  verified={l.verification === "VERIFIED"}
                  onMedia
                  locale={locale}
                />
              </div>
            </div>
            {photos.length > 1 && (
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {photos.slice(1, 5).map((m) => (
                  <li key={m.id} className="relative aspect-square overflow-hidden rounded-xl">
                    <Image
                      src={`/media/${m.storageKey}`}
                      alt={m.caption ?? ""}
                      fill
                      sizes="25vw"
                      className="object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 space-y-4">
              <p className="leading-relaxed whitespace-pre-line">{l.description}</p>
              {l.amenities.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {l.amenities.map((a) => (
                    <li
                      key={a}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm"
                    >
                      <Check className="size-3.5 text-success" />
                      {a}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {l.units.length > 0 && (
              <section className="mt-10" aria-labelledby="rooms">
                <h2 id="rooms" className="font-display text-xl font-bold">
                  {m.rooms}
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                  {l.units.map((u) => (
                    <li key={u.id} className="rounded-2xl border border-border bg-surface p-4">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 font-semibold">
                          <BedDouble className="size-4 text-accent" />
                          {u.name}
                        </span>
                        <StatusBadge
                          status={u.availability}
                          label={t.availability[u.availability]}
                        />
                      </div>
                      <p className="mt-2 text-sm text-text-muted">
                        {fcfa(u.price)} / {per(u.pricePeriod)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-border bg-surface p-6">
              <p className="text-xs font-semibold tracking-widest text-text-subtle uppercase">
                {t.types[l.type] ?? l.type} · {l.code}
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">{l.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-text-muted">
                <MapPin className="size-4" />
                {l.area}, {l.city}
              </p>
              <p className="mt-5 font-display text-3xl font-bold tabular">
                {fcfa(l.price)}
                {per(l.pricePeriod) && (
                  <span className="text-base font-normal text-text-muted">
                    {" "}
                    / {per(l.pricePeriod)}
                  </span>
                )}
              </p>
              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{m.source}</dt>
                  <dd>
                    <VerificationBadge verified={l.verification === "VERIFIED"} locale={locale} />
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{m.availability}</dt>
                  <dd>
                    <StatusBadge
                      status={avail === "TO_CONFIRM" ? "PENDING_VERIFICATION" : avail}
                      label={t.availability[avail]}
                    />
                  </dd>
                </div>
                {l.bedrooms !== null && (
                  <div className="flex justify-between">
                    <dt className="text-text-muted">{m.bedroomsLabel}</dt>
                    <dd>{l.bedrooms}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-6 flex flex-col gap-2">
                <BasketToggle id={l.id} title={l.title} className="w-full justify-center" />
                <a
                  href="/request"
                  className="inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold text-accent hover:underline"
                >
                  {m.review}
                </a>
              </div>
              {l.source === "AGENT" && l.verification !== "VERIFIED" && (
                <p className="mt-4 flex gap-2 text-xs text-text-muted">
                  <Clock className="mt-0.5 size-3.5 shrink-0" />
                  {m.agentNote}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
