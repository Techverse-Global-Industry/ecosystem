"use client";
import { useEffect, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { AnimatePresence, motion } from "@techverse/ui";
import { sampleEvent } from "./fixtures.ts";

/**
 * Subtle, temporary event highlight (spec §6): slides in, stays a few seconds,
 * then tucks away. The Events page stays the authoritative place.
 */
export function EventHighlight({ seconds = 8 }: { seconds?: number }) {
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const show = setTimeout(() => setOpen(true), 900);
    const hide = setTimeout(() => setOpen(false), 900 + seconds * 1000);
    return () => (clearTimeout(show), clearTimeout(hide));
  }, [seconds, run]);
  return (
    <div className="relative h-28 overflow-hidden rounded-2xl border border-dashed border-border">
      <button
        type="button"
        onClick={() => (setOpen(false), setRun((r) => r + 1))}
        className="absolute top-3 right-3 h-9 rounded-full border border-border px-3 text-xs text-text-muted hover:text-text"
      >
        Replay
      </button>
      <AnimatePresence>
        {open && (
          <motion.aside
            aria-label="Upcoming event"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.45, ease: [0.3, 0, 0, 1] }}
            className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-border-strong bg-bg-elevated/90 py-2 pr-2 pl-3 shadow-2xl backdrop-blur-md"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
              <CalendarDays className="size-4" aria-hidden="true" />
            </span>
            <a href="#events" className="min-w-0">
              <span className="block truncate text-sm font-medium text-text">
                {sampleEvent.title}
              </span>
              <span className="block text-xs text-text-muted">
                {sampleEvent.when} · {sampleEvent.where}
              </span>
            </a>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setOpen(false)}
              className="grid size-9 place-items-center rounded-lg text-text-subtle hover:text-text"
            >
              <X className="size-4" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
