import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { HeroMedia, Reveal } from "@techverse/ui";
import { sampleAreas } from "./fixtures.ts";

/**
 * Villa-Tour-style hero rebuilt for Benin: full-bleed aerial of Cadjèhoun
 * (Cotonou), a big headline, and a frosted card to choose an area.
 */
export function HousingHero() {
  return (
    <HeroMedia
      className="min-h-[100svh] text-white"
      overlayClassName="bg-[radial-gradient(ellipse_70%_60%_at_18%_88%,rgb(6_6_40/0.72),transparent_70%),linear-gradient(180deg,rgb(9_9_60/0.55)_0%,rgb(9_9_60/0.05)_30%,rgb(9_9_40/0.2)_55%,rgb(6_6_30/0.82)_100%)]"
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
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#" className="flex items-center gap-2" aria-label="TG Housing home">
          <Image
            src="/assets/brand/tg-housing-mark-white.png"
            alt=""
            width={492}
            height={180}
            className="h-7 w-auto"
            priority
          />
          <span className="font-display text-lg font-bold tracking-tight">TG Housing</span>
        </a>
        <nav
          aria-label="Showcase"
          className="hidden items-center gap-1 rounded-full border border-white/20 bg-white/10 p-1 text-sm backdrop-blur-md md:flex"
        >
          {["Homes", "Rooms", "Land", "Service apartments", "Events"].map((l) => (
            <a key={l} href="#listings" className="rounded-full px-4 py-2.5 hover:bg-white/15">
              {l}
            </a>
          ))}
        </nav>
        <a
          href="#tenant"
          className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#090985] hover:bg-white/90"
        >
          Tenant login
        </a>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-5rem)] max-w-7xl flex-col justify-end gap-8 px-5 pb-8 sm:px-8 sm:pb-12 lg:flex-row lg:items-end lg:justify-between">
        <Reveal className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-white/85">
            <MapPin className="size-4" aria-hidden="true" /> Cotonou · Abomey-Calavi · Porto-Novo ·
            Ouidah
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
            <p className="mt-3 font-display text-5xl font-bold tabular">
              {sampleAreas.reduce((a, b) => a + b.count, 0)}
            </p>
            <p className="text-sm text-white/80">
              listings across {sampleAreas.length} neighbourhoods
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-1.5">
              {sampleAreas.slice(0, 6).map((a) => (
                <li key={a.name}>
                  <a
                    href="#listings"
                    className="flex h-11 items-center justify-between rounded-xl bg-white/10 px-3 text-sm hover:bg-white/20"
                  >
                    <span className="truncate">{a.name}</span>
                    <span className="tabular text-white/70">{a.count}</span>
                  </a>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid grid-cols-3 border-t border-white/20 pt-4 text-center">
              <div>
                <dt className="text-2xs tracking-widest text-white/65 uppercase">Verified</dt>
                <dd className="mt-1 font-semibold tabular">3</dd>
              </div>
              <div>
                <dt className="text-2xs tracking-widest text-white/65 uppercase">Types</dt>
                <dd className="mt-1 font-semibold tabular">7</dd>
              </div>
              <div>
                <dt className="text-2xs tracking-widest text-white/65 uppercase">From</dt>
                <dd className="mt-1 font-semibold tabular">35k F</dd>
              </div>
            </dl>
            <a
              href="#listings"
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
  );
}
