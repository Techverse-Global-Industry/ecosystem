import Image from "next/image";
import { ArrowRight, BadgeCheck, CircleDashed, ClipboardList, MapPin } from "lucide-react";
import { ButtonLink, HeroMedia, Reveal } from "@techverse/ui";
import { areaSummary, searchListings } from "@techverse/domain-property";
import { housingHighlight, listPublishedHousingEvents } from "@techverse/domain-events";
import { currentActor } from "../../server/auth.ts";
import { db } from "../../server/db.ts";
import { dateTime, fcfa } from "../../server/format.ts";
import { SiteHeader } from "../../components/site/header.tsx";
import { ListingCard } from "../../components/listings/listing-card.tsx";
import { EventToast } from "../../components/site/event-toast.tsx";

export const revalidate = 60;

export default async function Home() {
  const actor = await currentActor();
  const [summary, latest, events, highlight] = await Promise.all([
    areaSummary(db),
    searchListings(db, actor, {}),
    listPublishedHousingEvents(db, { take: 3 }),
    housingHighlight(db),
  ]);
  return (
    <main>
      <HeroMedia
        className="min-h-[100svh] text-white"
        overlayClassName="bg-[linear-gradient(180deg,rgb(6_6_40/0.62)_0%,rgb(6_6_40/0.45)_40%,rgb(6_6_30/0.85)_100%)] lg:bg-[radial-gradient(ellipse_70%_60%_at_18%_88%,rgb(6_6_40/0.72),transparent_70%),linear-gradient(180deg,rgb(9_9_60/0.55)_0%,rgb(9_9_60/0.05)_30%,rgb(9_9_40/0.2)_55%,rgb(6_6_30/0.82)_100%)]"
        image={
          <Image
            src="/assets/photos/cotonou-cadjehoun-aerial.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_65%]"
          />
        }
      >
        <SiteHeader overlay />
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end gap-8 px-5 pt-24 pb-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-white/85">
              <MapPin className="size-4" aria-hidden="true" />{" "}
              {summary.areas
                .slice(0, 4)
                .map((a) => a.city)
                .filter((c, i, all) => all.indexOf(c) === i)
                .join(" · ") || "Benin"}
            </p>
            <h1 className="mt-4 font-display text-display-lg font-bold tracking-tight text-balance drop-shadow-[0_2px_24px_rgb(0_0_40/0.35)]">
              Find your place in Benin
            </h1>
            <p className="mt-4 max-w-md text-lg text-white/85">
              Verified homes, rooms and land, with video tours you can trust before you visit.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="w-full lg:w-[380px]">
            <div className="rounded-3xl border border-white/20 bg-[rgb(9_9_80/0.38)] p-5 shadow-[0_24px_60px_-20px_rgb(0_0_40/0.6)] backdrop-blur-2xl backdrop-saturate-150">
              <p className="text-2xs font-semibold tracking-[0.2em] text-white/70 uppercase">
                Choose your area
              </p>
              <p className="mt-3 font-display text-5xl font-bold tabular">{summary.total}</p>
              <p className="text-sm text-white/80">
                listings across {summary.areas.length} neighbourhoods
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-1.5">
                {summary.areas.slice(0, 6).map((a) => (
                  <li key={`${a.city}-${a.area}`}>
                    <a
                      href={`/listings?q=${encodeURIComponent(a.area)}`}
                      className="flex h-11 items-center justify-between rounded-xl bg-white/10 px-3 text-sm hover:bg-white/20"
                    >
                      <span className="truncate">{a.area}</span>
                      <span className="tabular text-white/70">{a.count}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 grid grid-cols-3 border-t border-white/20 pt-4 text-center">
                <div>
                  <dt className="text-2xs tracking-widest text-white/65 uppercase">Verified</dt>
                  <dd className="mt-1 font-semibold tabular">{summary.verified}</dd>
                </div>
                <div>
                  <dt className="text-2xs tracking-widest text-white/65 uppercase">Types</dt>
                  <dd className="mt-1 font-semibold tabular">{summary.types}</dd>
                </div>
                <div>
                  <dt className="text-2xs tracking-widest text-white/65 uppercase">From</dt>
                  <dd className="mt-1 font-semibold tabular">
                    {summary.fromMonthly ? fcfa(summary.fromMonthly) : "—"}
                  </dd>
                </div>
              </dl>
              <a
                href="/listings"
                className="mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-[#090985] hover:bg-white/90"
              >
                Browse listings <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        </div>
        <p className="absolute right-3 bottom-2 z-10 text-[10px] text-white/70">
          Photo: “Vue panoramique quartier Cadjèhoun” by Adoscam,{" "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0">
            CC BY-SA 4.0
          </a>
        </p>
      </HeroMedia>

      <section aria-labelledby="latest" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--tg-laterite)] uppercase">
              Listings
            </p>
            <h2 id="latest" className="mt-2 font-display text-display-sm font-bold tracking-tight">
              Every home says where it came from
            </h2>
          </div>
          <ButtonLink
            href="/listings"
            variant="secondary"
            iconRight={<ArrowRight className="size-4" />}
          >
            All listings
          </ButtonLink>
        </div>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latest.items.slice(0, 6).map((l) => (
            <li key={l.id}>
              <ListingCard l={l} />
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-surface-2">
        <div className="mx-auto grid max-w-7xl gap-4 px-5 py-16 sm:px-8 md:grid-cols-3">
          {[
            {
              icon: BadgeCheck,
              title: "Verified",
              body: "TG Housing has direct access to the property or has confirmed it recently.",
            },
            {
              icon: CircleDashed,
              title: "Agent listing · unconfirmed",
              body: "Supplied by an agent we work with. We check availability with them when you ask.",
            },
            {
              icon: ClipboardList,
              title: "One request, several homes",
              body: "Add up to five properties to your request. We confirm each one and get back to you.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl bg-surface p-6">
              <Icon className="size-6 text-accent" aria-hidden="true" />
              <h3 className="mt-3 font-display font-bold">{title}</h3>
              <p className="mt-1 text-sm text-text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {events.length > 0 && (
        <section aria-labelledby="ev" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
          <div className="flex items-end justify-between">
            <h2 id="ev" className="font-display text-display-sm font-bold tracking-tight">
              Events
            </h2>
            <a href="/events" className="text-sm font-semibold text-accent hover:underline">
              All events
            </a>
          </div>
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {events.map((e) => (
              <li key={e.id}>
                <a
                  href={`/events/${e.slug}`}
                  className="block rounded-2xl border border-border bg-surface p-5 hover:border-border-strong"
                >
                  <p className="text-xs font-semibold text-[var(--tg-laterite)]">
                    {dateTime(e.startsAt)}
                  </p>
                  <p className="mt-2 font-display font-bold">{e.title}</p>
                  <p className="mt-1 text-sm text-text-muted">
                    {e.venue}, {e.city}
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {highlight && (
        <EventToast
          title={highlight.title}
          when={dateTime(highlight.startsAt)}
          where={`${highlight.venue}, ${highlight.city}`}
          href={`/events/${highlight.slug}`}
        />
      )}
    </main>
  );
}
