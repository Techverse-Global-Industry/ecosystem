/** FCFA, dates and sizes for TechVerse pages, in the visitor's language. */
import { intlLocale, type Locale } from "@techverse/ui";
export const fcfa = (amount: { toFixed(n: number): string } | number) =>
  `${Number(typeof amount === "number" ? amount : amount.toFixed(2)).toLocaleString("fr-FR")} FCFA`;
export const shortDate = (d: Date, locale: Locale = "en") =>
  d.toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  });
export const eventDate = (d: Date, locale: Locale = "en") =>
  d.toLocaleString(intlLocale(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
export const fileSize = (bytes: number | bigint, locale: Locale = "en") => {
  const n = Number(bytes);
  const [mb, kb] = locale === "fr" ? ["Mo", "Ko"] : ["MB", "KB"];
  return n > 1024 * 1024
    ? `${(n / 1024 / 1024).toLocaleString(intlLocale(locale), { maximumFractionDigits: 1 })} ${mb}`
    : `${Math.max(1, Math.round(n / 1024))} ${kb}`;
};
