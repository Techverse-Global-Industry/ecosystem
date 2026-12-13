"use client";
import { cn } from "../cn.ts";
import { LOCALE_COOKIE, LOCALES, type Locale } from "./locale.ts";
import { useLocale } from "./provider.tsx";

const NAMES: Record<Locale, string> = { en: "English", fr: "Français" };

/** EN | FR switch for the top of the page. Remembers the choice for a year (D-068). */
export function LanguageToggle({
  className,
  onMedia = false,
}: {
  className?: string;
  /** Over a photo or video: white text on frosted glass. */
  onMedia?: boolean;
}) {
  const current = useLocale();
  const choose = (l: Locale) => {
    if (l === current) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    // Also remembered on the account when signed in, for notifications (best effort).
    fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: l }),
    })
      .catch(() => undefined)
      .finally(() => window.location.reload());
  };
  return (
    <div
      role="group"
      aria-label="Language / Langue"
      className={cn(
        "inline-flex h-10 shrink-0 items-center rounded-full border p-0.5 text-xs font-semibold",
        onMedia ? "border-white/30 bg-white/10 backdrop-blur" : "border-border-strong",
        className,
      )}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          aria-label={NAMES[l]}
          onClick={() => choose(l)}
          className={cn(
            "h-9 min-w-11 rounded-full px-2.5 uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
            l === current
              ? onMedia
                ? "bg-white text-[#0b0c2a]"
                : "bg-text text-bg"
              : onMedia
                ? "text-white/80 hover:text-white"
                : "text-text-muted hover:text-text",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
