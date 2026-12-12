"use client";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "@techverse/ui";
import { useT } from "../../i18n/client.ts";
import { NAV } from "./nav.ts";

export function MobileMenu({ account }: { account: { href: string; label: string } }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button
        type="button"
        aria-label={t.nav.openMenu}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="grid size-11 place-items-center rounded-lg text-text lg:hidden"
      >
        <Menu className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-xl lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center justify-end p-3">
              <button
                type="button"
                aria-label={t.nav.closeMenu}
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center rounded-lg"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav aria-label={t.nav.main} className="flex flex-col gap-1 px-6">
              {[
                ...NAV.map((n) => ({ href: n.href, label: t.nav[n.key] })),
                { href: "/services", label: t.nav.services },
                { href: "/contact", label: t.nav.contact },
                account,
              ].map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i }}
                  className="flex h-14 items-center border-b border-border font-display text-2xl font-semibold"
                >
                  {l.label}
                </motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
