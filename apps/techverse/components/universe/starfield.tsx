"use client";
import { useEffect, useRef } from "react";

/**
 * Deep-space backdrop on a single <canvas>: drifting, twinkling stars with a
 * faint gold nebula. Pauses off-screen and in background tabs, caps DPR at 2,
 * and renders one still frame for reduced motion.
 */
export function Starfield({ className, density = 1 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    type Star = { x: number; y: number; z: number; r: number; tw: number; gold: boolean };
    let stars: Star[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(((w * h) / 2600) * density);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        z: Math.random() * 0.9 + 0.1,
        r: Math.random() * 1.1 + 0.2,
        tw: Math.random() * Math.PI * 2,
        gold: Math.random() < 0.12,
      }));
    };

    const draw = (t: number) => {
      ctx.fillStyle = "#05060a";
      ctx.fillRect(0, 0, w, h);
      // nebula glow
      const g = ctx.createRadialGradient(
        w * 0.68,
        h * 0.48,
        0,
        w * 0.68,
        h * 0.48,
        Math.max(w, h) * 0.55,
      );
      g.addColorStop(0, "rgba(243,124,8,0.10)");
      g.addColorStop(0.35, "rgba(240,173,80,0.05)");
      g.addColorStop(1, "rgba(5,6,10,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const g2 = ctx.createRadialGradient(
        w * 0.15,
        h * 0.85,
        0,
        w * 0.15,
        h * 0.85,
        Math.max(w, h) * 0.45,
      );
      g2.addColorStop(0, "rgba(90,110,255,0.06)");
      g2.addColorStop(1, "rgba(5,6,10,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      for (const s of stars) {
        if (!reduced) {
          s.x -= s.z * 0.06;
          if (s.x < -2) s.x = w + 2;
        }
        const twinkle = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t / 900 + s.tw);
        ctx.globalAlpha = Math.min(1, s.z * twinkle + 0.1);
        ctx.fillStyle = s.gold ? "#f6c98a" : "#e9eefc";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.6 + s.z * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number) => {
      draw(t);
      if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    resize();
    draw(0);
    if (!reduced) raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      cancelAnimationFrame(raf);
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && visible && !reduced) raf = requestAnimationFrame(loop);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [density]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
