"use client";
import { useT } from "../../i18n/client.ts";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "@techverse/ui";

export function MobileNav({
  links,
  overlay,
}: {
  links: { href: string; label: string }[];
  overlay: boolean;
}) {
  const t = useT().nav;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={t.openMenu}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`grid size-11 place-items-center rounded-full lg:hidden ${overlay ? "bg-white/15 backdrop-blur" : "border border-border"}`}
      >
        <Menu className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-bg text-text lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex justify-end p-3">
              <button
                type="button"
                aria-label={t.closeMenu}
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav aria-label={t.main} className="flex flex-col px-6">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="flex h-14 items-center border-b border-border font-display text-2xl font-bold"
                >
                  {l.label}
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
