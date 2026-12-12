"use client";
import { useT } from "../../i18n/client.ts";
import { useEffect, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { AnimatePresence, motion } from "@techverse/ui";

/** Subtle, temporary event highlight (spec §6): appears briefly, then tucks away. Once per session. */
export function EventToast({
  title,
  when,
  where,
  href,
  seconds = 9,
}: {
  title: string;
  when: string;
  where: string;
  href: string;
  seconds?: number;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = `tv-highlight:${href}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const show = setTimeout(() => setOpen(true), 2500);
    const hide = setTimeout(() => setOpen(false), 2500 + seconds * 1000);
    return () => (clearTimeout(show), clearTimeout(hide));
  }, [href, seconds]);
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label={t.home.upcomingEvent}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border border-border-strong bg-bg-elevated/95 py-2 pr-2 pl-3 shadow-2xl backdrop-blur-md sm:max-w-sm"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
            <CalendarDays className="size-4" aria-hidden="true" />
          </span>
          <a href={href} className="min-w-0">
            <span className="block truncate text-sm font-medium">{title}</span>
            <span className="block truncate text-xs text-text-muted">
              {when} · {where}
            </span>
          </a>
          <button
            type="button"
            aria-label={t.home.dismiss}
            onClick={() => setOpen(false)}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-text-subtle hover:text-text"
          >
            <X className="size-4" />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
