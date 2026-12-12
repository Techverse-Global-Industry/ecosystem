"use client";
import { useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { useLocale, useUiText } from "../i18n/provider.tsx";
import { cn } from "../cn.ts";
import { useMediaPolicy } from "../hooks/use-media-policy.ts";
import { useInView } from "../hooks/use-in-view.ts";
import { KenBurns } from "../motion/motion.tsx";
import { VerificationBadge } from "./badge.tsx";

export interface VideoSource {
  /** Stream CDN playback URL (MP4 rendition or HLS manifest once the CDN is wired). */
  src: string;
  type?: string;
  /** Poster image URL shown before/instead of playback. */
  poster: string;
}

/**
 * Cinematic hero background. Plays a muted, looping, inline video only when the
 * device allows it; otherwise shows the still image with a slow push-in, or a
 * plain still for reduced motion (CLAUDE.md §3c).
 */
export function HeroMedia({
  image,
  video,
  children,
  className,
  overlayClassName,
}: {
  image: ReactNode;
  video?: VideoSource;
  children?: ReactNode;
  className?: string;
  overlayClassName?: string;
}) {
  const policy = useMediaPolicy();
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: "0px" });
  const playVideo = Boolean(video) && policy.allowVideo && inView;
  return (
    <div ref={ref} className={cn("relative isolate overflow-hidden", className)}>
      <div className="absolute inset-0 -z-10">
        {playVideo && video ? (
          <video
            className="h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            poster={video.poster}
            aria-hidden="true"
          >
            <source src={video.src} type={video.type ?? "video/mp4"} />
          </video>
        ) : policy.allowAmbientMotion ? (
          <KenBurns>{image}</KenBurns>
        ) : (
          image
        )}
      </div>
      {overlayClassName && (
        <div aria-hidden="true" className={cn("absolute inset-0 -z-10", overlayClassName)} />
      )}
      {children}
    </div>
  );
}

export interface PropertyCardProps {
  href: string;
  title: string;
  location: string;
  typeLabel: string;
  price: string;
  period?: string;
  facts?: string[];
  verified: boolean;
  availability: ReactNode;
  /** Poster/photo element (e.g. next/image with `fill`). */
  image: ReactNode;
  video?: VideoSource;
  selected?: boolean;
  onToggleSelect?: () => void;
  /** Custom action in the price row (e.g. a client component from a server page). */
  action?: ReactNode;
  className?: string;
}

/**
 * Video-first listing card. The preview video only loads when the user hovers or
 * focuses the card (fine pointer) or taps "Video tour" — never for every card up front.
 */
export function PropertyCard({
  href,
  title,
  location,
  typeLabel,
  price,
  period,
  facts = [],
  verified,
  availability,
  image,
  video,
  selected = false,
  onToggleSelect,
  action,
  className,
}: PropertyCardProps) {
  const ui = useUiText();
  const policy = useMediaPolicy();
  const [active, setActive] = useState(false);
  const canPreview = Boolean(video) && !policy.reducedMotion;
  // Hover previews need allowVideo; an explicit tap on "Video tour" plays even on Save-Data.
  const playing = canPreview && active;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-[box-shadow,transform] duration-[var(--duration-base)] ease-[var(--ease-standard)] hover:-translate-y-1 hover:shadow-[0_24px_48px_-28px_rgb(20_21_42/0.45)]",
        selected && "ring-2 ring-accent",
        className,
      )}
      onPointerEnter={(e) => e.pointerType === "mouse" && policy.allowVideo && setActive(true)}
      onPointerLeave={() => setActive(false)}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <div className="absolute inset-0 transition-transform duration-[var(--duration-slow)] ease-[var(--ease-emphasized)] group-hover:scale-[1.04]">
          {image}
        </div>
        {playing && video && (
          <video
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            poster={video.poster}
            aria-hidden="true"
          >
            <source src={video.src} type={video.type ?? "video/mp4"} />
          </video>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent"
        />
        <div className="absolute top-3 left-3">
          <VerificationOnMedia verified={verified} />
        </div>
        {video && (
          <button
            type="button"
            onClick={() => setActive((a) => !a)}
            aria-pressed={active}
            className="absolute right-3 bottom-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/55 px-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/70"
          >
            <Play className="size-3.5 fill-current" aria-hidden="true" />
            {active ? ui.playing : ui.videoTour}
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-text-subtle uppercase">
            {typeLabel}
          </p>
          <h3 className="mt-1 font-display text-base leading-snug font-semibold text-text">
            <a href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
              {title}
            </a>
          </h3>
          <p className="mt-1 text-sm text-text-muted">{location}</p>
          <div className="mt-2">{availability}</div>
        </div>
        {facts.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3">
          <p className="font-display text-lg font-semibold tabular text-text">
            {price}
            {period && <span className="text-sm font-normal text-text-muted"> / {period}</span>}
          </p>
          {action}
          {!action && onToggleSelect && (
            <button
              type="button"
              onClick={onToggleSelect}
              aria-pressed={selected}
              className={cn(
                "relative z-10 inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                selected
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-border text-text hover:border-accent hover:text-accent",
              )}
            >
              {selected ? ui.inRequest : ui.addToRequest}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function VerificationOnMedia({ verified }: { verified: boolean }) {
  return <VerificationBadge verified={verified} onMedia locale={useLocale()} />;
}
