"use client";
import { useEffect, useRef, useState } from "react";

/** True once (or while, with `once: false`) the element is near the viewport. */
export function useInView<T extends Element>(opts: { rootMargin?: string; once?: boolean } = {}) {
  const { rootMargin = "200px", once = true } = opts;
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, once]);
  return { ref, inView };
}
