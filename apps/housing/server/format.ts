/** Formatting for TG Housing pages (FCFA, Benin time), in the visitor's language. */
import { intlLocale, type Locale } from "@techverse/ui";
export const fcfa = (amount: { toFixed(n: number): string } | number) =>
  `${Number(typeof amount === "number" ? amount : amount.toFixed(2)).toLocaleString("fr-FR")} F`;
export const period = (p: string) => (p === "month" ? "month" : p === "year" ? "year" : "");
export const shortDate = (d: Date, locale: Locale = "en") =>
  d.toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  });
export const dateTime = (d: Date, locale: Locale = "en") =>
  d.toLocaleString(intlLocale(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
export const ago = (
  d: Date | null,
  w: { never: string; today: string; yesterday: string; daysAgo: string } = {
    never: "never",
    today: "today",
    yesterday: "yesterday",
    daysAgo: "{n} days ago",
  },
) => {
  if (!d) return w.never;
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return days <= 0 ? w.today : days === 1 ? w.yesterday : w.daysAgo.replace("{n}", String(days));
};
/** Video playback URL for a Cloudflare Stream id, when the stream account is configured (D-045). */
export const streamUrls = (id: string | null) => {
  const code = process.env.STREAM_CUSTOMER_CODE;
  if (!id || !code) return null;
  return {
    src: `https://customer-${code}.cloudflarestream.com/${id}/manifest/video.m3u8`,
    poster: `https://customer-${code}.cloudflarestream.com/${id}/thumbnails/thumbnail.jpg?time=2s&height=600`,
    type: "application/x-mpegURL",
  };
};
