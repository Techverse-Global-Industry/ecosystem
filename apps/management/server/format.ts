/** Display helpers (FCFA, Benin time), in the admin's language. */
import { intlLocale, type Locale } from "@techverse/ui";
export const fcfa = (n: number | { toFixed(d: number): string }) => {
  const v = typeof n === "number" ? n : Number(n.toFixed(2));
  return `${v.toLocaleString("fr-FR")} F`;
};
export const day = (d: Date | string, locale: Locale = "en") =>
  new Date(d).toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  });
export const dateTime = (d: Date | string, locale: Locale = "en") =>
  new Date(d).toLocaleString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
export const SOURCE = {
  HOUSING: "TG Housing",
  TECHVERSE: "TechVerse Global",
  MANAGEMENT: "TG Management",
} as const;
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
/** Build a URL with the current filters plus overrides (empty values dropped). */
export function withParams(
  path: string,
  params: Record<string, string | number | undefined | null>,
) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
