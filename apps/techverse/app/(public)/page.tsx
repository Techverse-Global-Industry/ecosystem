import { ArrowRight, MessageCircle, Search } from "lucide-react";
import { Button, ButtonLink, Reveal, Stagger } from "@techverse/ui";
import {
  activeAnnouncements,
  catalogStats,
  featuredProjects,
  listCommunityLinks,
  listProducts,
} from "@techverse/domain-catalog";
import { activeHighlight, listPublicEvents } from "@techverse/domain-events";
import { db } from "../../server/db.ts";
import { eventDate } from "../../server/format.ts";
import { SiteHeader } from "../../components/site/header.tsx";
import { Starfield } from "../../components/universe/starfield.tsx";
import { OrbitSystem, type Body } from "../../components/universe/orbit-system.tsx";
import { ProjectCard } from "../../components/catalog/project-card.tsx";
import { EventToast } from "../../components/site/event-toast.tsx";

export const revalidate = 60;

const PRODUCT_HUES = ["#3b3bff", "#e9a23b", "#9b6bff", "#2fc4b2", "#ff7a6b", "#5fd39a"];
const STATUS_LABEL: Record<string, string> = {
  LIVE: "Live",
  BETA: "Beta",
  IN_DEVELOPMENT: "In development",
  PLANNED: "Planned",
};

export default async function Home() {
  const [products, projects, stats, events, highlight, community, announcements] =
    await Promise.all([
      listProducts(db),
      featuredProjects(db),
      catalogStats(db),
      listPublicEvents(db, { take: 3 }),
      activeHighlight(db),
      listCommunityLinks(db),
      activeAnnouncements(db),
    ]);
  const whatsapp = community.find((c) => c.platform === "whatsapp");

  const offer: Body[] = [
    {
      id: "projects",
      label: "Projects",
      sublabel: `${stats.projects} resources`,
      href: "/projects",
      hue: "#f0ad50",
    },
    { id: "training", label: "Training", sublabel: "Courses", href: "/training", hue: "#f37c08" },
    { id: "events", label: "Events", sublabel: "What’s on", href: "/events", hue: "#ffd18a" },
    {
      id: "community",
      label: "Community",
      sublabel: "WhatsApp",
      href: "/community",
      hue: "#5fd39a",
    },
  ];
  const bodies: Body[] = products.map((p, i) => ({
    id: p.slug,
    label: p.name,
    sublabel: STATUS_LABEL[p.status] ?? p.status,
    href: `/products/${p.slug}`,
    hue: PRODUCT_HUES[i % PRODUCT_HUES.length]!,
  }));

  return (
    <main>
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        <Starfield className="absolute inset-0 -z-10 h-full w-full" />
        <SiteHeader overlay />
        {announcements[0] && (
          <div className="relative z-10 mx-auto mt-16 w-full max-w-7xl px-5 sm:px-8">
            <p className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-text-muted backdrop-blur">
              <span className="font-medium text-accent">Announcement · </span>
              {announcements[0].title}
            </p>
          </div>
        )}
        <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 px-5 pt-20 pb-10 sm:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] lg:pt-16">
          <Reveal className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 font-mono text-2xs tracking-widest text-accent uppercase backdrop-blur">
              The TechVerse ecosystem
            </p>
            <h1 className="mt-5 font-display text-display-lg font-semibold tracking-tight text-balance lg:text-[clamp(3rem,4.6vw,5.25rem)]">
              A universe of{" "}
              <span className="bg-gradient-to-r from-[#ffd18a] via-accent to-accent-strong bg-clip-text text-transparent">
                technology
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-text-muted">
              Products, project resources, training, events and a community, all orbiting one
              TechVerse.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/projects" size="lg" iconRight={<ArrowRight className="size-4" />}>
                Explore projects
              </ButtonLink>
              <ButtonLink
                href="/community"
                size="lg"
                variant="secondary"
                icon={<MessageCircle className="size-4" />}
              >
                Join the community
              </ButtonLink>
            </div>
          </Reveal>
          <div className="relative mx-auto w-full max-w-[680px] lg:-mr-8 lg:max-w-none">
            <OrbitSystem
              rings={[
                { bodies: offer, radius: 0.5, period: 80, size: 18 },
                { bodies, radius: 0.84, period: 140, size: 26 },
              ]}
            />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg to-transparent"
        />
      </section>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <section aria-labelledby="mk" className="py-16 sm:py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="font-mono text-xs tracking-widest text-accent uppercase">
                Projects marketplace
              </p>
              <h2
                id="mk"
                className="mt-2 font-display text-display-sm font-semibold tracking-tight"
              >
                Learn from real project resources
              </h2>
              <p className="mt-3 text-text-muted">
                Templates, source-code demonstrations, datasets and documentation guides, organised
                by department and level.
              </p>
            </div>
            <form
              action="/projects"
              method="get"
              role="search"
              className="flex w-full max-w-md gap-2"
            >
              <label htmlFor="home-q" className="sr-only">
                Search resources
              </label>
              <input
                id="home-q"
                name="q"
                placeholder="Search projects…"
                className="h-11 flex-1 rounded-lg border border-border bg-bg-elevated px-3.5 text-sm outline-none focus:border-accent"
              />
              <Button type="submit" variant="secondary" icon={<Search className="size-4" />}>
                Search
              </Button>
            </form>
          </div>
          {projects.length ? (
            <Stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <ProjectCard key={p.code} p={{ ...p, price: p.price }} />
              ))}
            </Stagger>
          ) : (
            <p className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center text-text-muted">
              New resources are being prepared.
            </p>
          )}
          <a
            href="/projects"
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            Browse all resources <ArrowRight className="size-4" />
          </a>
        </section>

        <section aria-labelledby="pr" className="border-t border-border py-16 sm:py-24">
          <p className="font-mono text-xs tracking-widest text-accent uppercase">Products</p>
          <h2 id="pr" className="mt-2 font-display text-display-sm font-semibold tracking-tight">
            What TechVerse is building
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => (
              <a
                key={p.slug}
                href={`/products/${p.slug}`}
                className="group flex items-start gap-4 rounded-2xl border border-border bg-surface p-5 hover:border-border-strong"
              >
                <span
                  aria-hidden="true"
                  className="mt-1 size-9 shrink-0 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 32% 30%, #fff8, ${PRODUCT_HUES[i % PRODUCT_HUES.length]} 40%, #05060a)`,
                  }}
                />
                <span>
                  <span className="block font-display font-semibold">{p.name}</span>
                  <span className="mt-0.5 block text-sm text-text-muted">{p.description}</span>
                  <span className="mt-2 inline-block text-xs text-text-subtle">
                    {STATUS_LABEL[p.status]}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <section aria-labelledby="ev" className="border-t border-border py-16 sm:py-24">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs tracking-widest text-accent uppercase">Events</p>
              <h2
                id="ev"
                className="mt-2 font-display text-display-sm font-semibold tracking-tight"
              >
                What’s on
              </h2>
            </div>
            <a href="/events" className="text-sm font-medium text-accent hover:underline">
              All events
            </a>
          </div>
          {events.length ? (
            <ul className="mt-8 grid gap-3 md:grid-cols-3">
              {events.map((e) => (
                <li key={e.slug}>
                  <a
                    href={`/events/${e.slug}`}
                    className="block h-full rounded-2xl border border-border bg-surface p-5 hover:border-border-strong"
                  >
                    <p className="text-xs text-accent">{eventDate(e.startsAt)}</p>
                    <p className="mt-2 font-display font-semibold">{e.title}</p>
                    <p className="mt-1 text-sm text-text-muted">{e.location}</p>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 text-text-muted">
              No upcoming events right now. Check back soon or follow the community.
            </p>
          )}
        </section>

        <section className="my-16 overflow-hidden rounded-3xl border border-border bg-[radial-gradient(120%_120%_at_0%_0%,rgb(240_173_80/0.18),transparent_60%)] p-8 sm:p-12">
          <h2 className="max-w-xl font-display text-display-sm font-semibold tracking-tight">
            Build with the TechVerse community
          </h2>
          <p className="mt-3 max-w-xl text-text-muted">
            Announcements, events and help from people learning and building together.
          </p>
          <div className="mt-6">
            {whatsapp ? (
              <ButtonLink
                href={whatsapp.url}
                rel="noopener noreferrer"
                target="_blank"
                size="lg"
                icon={<MessageCircle className="size-4" />}
              >
                Join on WhatsApp
              </ButtonLink>
            ) : (
              <ButtonLink href="/community" size="lg" variant="secondary">
                See community
              </ButtonLink>
            )}
          </div>
        </section>
      </div>
      {highlight && (
        <EventToast
          title={highlight.title}
          when={eventDate(highlight.startsAt)}
          where={highlight.location}
          href={`/events/${highlight.slug}`}
        />
      )}
    </main>
  );
}
