"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@techverse/ui";

export interface Body {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  /** CSS colour for the planet's glow. */
  hue: string;
}

interface Ring {
  bodies: Body[];
  /** Radius as a fraction of the system's half-width. */
  radius: number;
  /** Seconds per revolution. */
  period: number;
  size: number;
}

/**
 * TechVerse at the centre, its offer on the inner orbit and its products on the
 * outer one. Orbits are ellipses (tilted plane); bodies behind the core dim and
 * shrink. Hovering or focusing a body pauses its ring. Every body is a real link.
 */
export function OrbitSystem({ rings, className }: { rings: Ring[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const bodyRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const [paused, setPaused] = useState<number | null>(null);
  // Narrow screens get a taller, more open orbital plane so labels don't collide.
  const [compact, setCompact] = useState(false);
  const tilt = compact ? 0.62 : 0.36;
  const aspect = compact ? 0.92 : 0.62;
  const squeeze = compact ? 0.74 : 1; // horizontal narrowing so labels stay on screen
  const pausedRef = useRef<number | null>(null);
  pausedRef.current = paused;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const angles = rings.map(() => 0);
    let last = performance.now();
    let raf = 0;
    let visible = true;
    const TILT = tilt; // ellipse squash: how flat the orbital plane looks
    const SQUEEZE = squeeze;

    const place = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      const half = Math.min(w / 2, h / 2 / TILT) * 0.98;
      rings.forEach((ring, ri) => {
        const a = half * ring.radius * SQUEEZE;
        const b = half * ring.radius * TILT;
        ring.bodies.forEach((body, bi) => {
          const node = bodyRefs.current.get(body.id);
          if (!node) return;
          const theta = angles[ri]! + (bi / ring.bodies.length) * Math.PI * 2;
          const x = cx + a * Math.cos(theta);
          const y = cy + b * Math.sin(theta);
          const depth = (Math.sin(theta) + 1) / 2; // 0 = far (behind), 1 = near
          const scale = 0.72 + depth * 0.38;
          node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          node.style.zIndex = String(depth > 0.5 ? 30 : 10);
          node.style.opacity = String(0.45 + depth * 0.55);
        });
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      rings.forEach((ring, ri) => {
        if (pausedRef.current !== ri) angles[ri]! += ((Math.PI * 2) / ring.period) * dt;
      });
      place();
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };

    place();
    if (!reduced) raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() => {
      setCompact(el.clientWidth < 520);
      place();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      cancelAnimationFrame(raf);
      if (visible && !reduced) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [rings, tilt, squeeze]);

  return (
    <div
      ref={box}
      style={{ aspectRatio: `1 / ${aspect}` }}
      className={cn("@container relative w-full select-none", className)}
    >
      {/* orbital paths */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 100 ${aspect * 100}`}
        preserveAspectRatio="none"
      >
        {rings.map((r, i) => (
          <ellipse
            key={i}
            cx="50"
            cy={aspect * 50}
            rx={49 * r.radius * squeeze}
            ry={49 * r.radius * tilt}
            fill="none"
            stroke="url(#orbit-stroke)"
            strokeWidth="0.18"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <defs>
          <linearGradient id="orbit-stroke" x1="0" x2="1">
            <stop offset="0" stopColor="#f0ad50" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#f0ad50" stopOpacity="0.5" />
            <stop offset="1" stopColor="#f0ad50" stopOpacity="0.05" />
          </linearGradient>
        </defs>
      </svg>

      {/* the core */}
      <div className="absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        <div
          aria-hidden="true"
          className="absolute inset-[-60%] rounded-full bg-[radial-gradient(circle,rgb(243_124_8/0.35),rgb(240_173_80/0.08)_45%,transparent_70%)] blur-xl animate-pulse-soft"
        />
        <Image
          src="/assets/brand/techverse-emblem.png"
          alt="TechVerse Global"
          width={480}
          height={428}
          priority
          className="relative w-[clamp(64px,17cqw,150px)] drop-shadow-[0_0_24px_rgb(243_124_8/0.45)]"
        />
      </div>

      {rings.map((ring, ri) =>
        ring.bodies.map((body) => (
          <a
            key={body.id}
            href={body.href}
            ref={(n) => {
              if (n) bodyRefs.current.set(body.id, n);
              else bodyRefs.current.delete(body.id);
            }}
            onPointerEnter={() => setPaused(ri)}
            onPointerLeave={() => setPaused(null)}
            onFocus={() => setPaused(ri)}
            onBlur={() => setPaused(null)}
            className="group absolute top-0 left-0 flex items-center gap-2.5 rounded-full py-1 pr-3.5 pl-1 will-change-transform focus-visible:outline-2 focus-visible:outline-[var(--tv-focus)]"
          >
            <span
              aria-hidden="true"
              className="block rounded-full transition-transform duration-300 group-hover:scale-110"
              style={{
                width: ring.size,
                height: ring.size,
                background: `radial-gradient(circle at 32% 30%, #fff8 0%, ${body.hue} 38%, #05060a 100%)`,
                boxShadow: `0 0 ${ring.size * 0.9}px ${body.hue}66, inset -${ring.size * 0.18}px -${ring.size * 0.2}px ${ring.size * 0.35}px #0009`,
              }}
            />
            <span className="flex flex-col leading-tight">
              <span
                className={cn(
                  "font-semibold whitespace-nowrap text-text",
                  compact ? "text-xs" : "text-[0.8125rem]",
                )}
              >
                {body.label}
              </span>
              {!compact && (
                <span className="text-2xs whitespace-nowrap text-text-subtle">{body.sublabel}</span>
              )}
            </span>
          </a>
        )),
      )}
    </div>
  );
}
