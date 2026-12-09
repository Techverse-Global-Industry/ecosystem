/** FCFA formatting used across TechVerse pages. */
export const fcfa = (amount: { toFixed(n: number): string } | number) =>
  `${Number(typeof amount === "number" ? amount : amount.toFixed(2)).toLocaleString("fr-FR")} FCFA`;
export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const eventDate = (d: Date) =>
  d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
export const fileSize = (bytes: number | bigint) => {
  const n = Number(bytes);
  return n > 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;
};
