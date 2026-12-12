/** Languages the public sites offer (D-068). No React here: usable on the server too. */
export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "tv-lang";
/** Benin is French-speaking: French unless the visitor chose otherwise or their browser prefers English. */
export const DEFAULT_LOCALE: Locale = "fr";

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

/** The visitor's choice (cookie) wins; otherwise the browser's first en/fr preference; otherwise French. */
export function resolveLocale(
  cookie: string | undefined | null,
  acceptLanguage: string | null,
): Locale {
  if (isLocale(cookie)) return cookie;
  const prefs = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.trim().toLowerCase().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1);
      return { lang: tag.split("-")[0], q: Number.isFinite(q) ? q : 0 };
    })
    .filter((p) => p.q > 0)
    .sort((a, b) => b.q - a.q);
  const hit = prefs.find((p) => isLocale(p.lang));
  return hit ? (hit.lang as Locale) : DEFAULT_LOCALE;
}

/** Fill `{name}` placeholders: fmt("Rent due in {n} days", { n: 5 }). */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** BCP 47 tag for dates and numbers. */
export const intlLocale = (l: Locale) => (l === "fr" ? "fr-FR" : "en-GB");
