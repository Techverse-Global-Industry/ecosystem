"use client";
import { useEffect } from "react";

/**
 * Registers `/sw.js` (installable shell + offline page, spec §3). Apps pass
 * `enabled` only in production: in development it would serve stale assets while you edit.
 */
export function ServiceWorkerRegistration({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // The site works without it; nothing to tell the user.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, [enabled]);
  return null;
}
