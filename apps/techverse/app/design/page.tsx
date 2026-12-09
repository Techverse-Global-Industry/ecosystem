import type { Metadata } from "next";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Button, ComponentGallery, Reveal, Stagger } from "@techverse/ui";
import { Starfield } from "../../components/universe/starfield";
import { OrbitSystem, type Body } from "../../components/universe/orbit-system";
import { ProjectCard } from "../../components/design/project-card";
import { EventHighlight } from "../../components/design/event-highlight";
import { ShowcaseSection } from "../../components/design/section";
import { sampleProjects } from "../../components/design/fixtures";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

/** What TechVerse offers: the inner orbit. */
const offer: Body[] = [
  {
    id: "projects",
    label: "Projects",
    sublabel: "Resource marketplace",
    href: "#marketplace",
    hue: "#f0ad50",
  },
  { id: "training", label: "Training", sublabel: "Courses", href: "#training", hue: "#f37c08" },
  { id: "events", label: "Events", sublabel: "What’s on", href: "#events", hue: "#ffd18a" },
  { id: "community", label: "Community", sublabel: "WhatsApp", href: "#community", hue: "#5fd39a" },
];
/** TechVerse products (seeded names and statuses): the outer orbit. */
const products: Body[] = [
  {
    id: "tg-housing",
    label: "TG Housing",
    sublabel: "In development",
    href: "#products",
    hue: "#3b3bff",
  },
  {
    id: "tg-management",
    label: "TG Management",
    sublabel: "In development",
    href: "#products",
    hue: "#e9a23b",
  },
  { id: "tg-arena", label: "TG Arena", sublabel: "Planned", href: "#products", hue: "#9b6bff" },
  { id: "tg-secure", label: "TG Secure", sublabel: "Planned", href: "#products", hue: "#2fc4b2" },
  {
    id: "tg-commerce",
    label: "TG Commerce",
    sublabel: "Planned",
    href: "#products",
    hue: "#ff7a6b",
  },
];

export default function DesignPage() {
  return (
    <main>
      {/* ---------------------------------------------------------- hero */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        <Starfield className="absolute inset-0 -z-10 h-full w-full" />
        <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <a
            href="#"
            className="flex items-center gap-2 font-display text-sm font-semibold tracking-wide"
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-accent shadow-[0_0_12px_var(--tv-accent)]"
            />
            TechVerse Global
          </a>
          <nav aria-label="Showcase" className="hidden gap-6 text-sm text-text-muted md:flex">
            <a href="#marketplace" className="hover:text-text">
              Marketplace
            </a>
            <a href="#events" className="hover:text-text">
              Events
            </a>
            <a href="#components" className="hover:text-text">
              Components
            </a>
          </nav>
        </header>

        <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 px-5 pb-10 sm:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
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
              <Button size="lg" iconRight={<ArrowRight className="size-4" />}>
                Explore projects
              </Button>
              <Button size="lg" variant="secondary" icon={<MessageCircle className="size-4" />}>
                Join the community
              </Button>
            </div>
          </Reveal>
          <div className="relative mx-auto w-full max-w-[680px] lg:max-w-none lg:-mr-8">
            <OrbitSystem
              rings={[
                { bodies: offer, radius: 0.5, period: 80, size: 18 },
                { bodies: products, radius: 0.84, period: 140, size: 26 },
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
        <ShowcaseSection
          id="marketplace"
          eyebrow="Projects marketplace"
          title="Learning resources, clearly priced"
          description="Cards for the main revenue area. Real data, search and filters arrive in Checkpoint 4. The cards below are sample data."
        >
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sampleProjects.map((p) => (
              <ProjectCard key={p.code} p={p} />
            ))}
          </Stagger>
        </ShowcaseSection>

        <ShowcaseSection
          id="events"
          eyebrow="Events"
          title="A subtle, temporary highlight"
          description="It slides in, stays a few seconds, then tucks away. It is never an ad-style interruption (spec §6)."
        >
          <EventHighlight />
        </ShowcaseSection>

        <ShowcaseSection
          id="components"
          eyebrow="Design system"
          title="Core components · TechVerse theme"
          description="The same components power all three products. Only the palette and display face change."
        >
          <ComponentGallery />
        </ShowcaseSection>

        <footer className="border-t border-border py-10 text-sm text-text-subtle">
          TechVerse Global design system · Checkpoint 2 · All records shown are sample data.
        </footer>
      </div>
    </main>
  );
}
