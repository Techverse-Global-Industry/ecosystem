/**
 * The standard PDF fonts only cover Windows-1252. Normalise spaces used by
 * French number formatting and replace anything else unencodable, so a name
 * or title with unusual characters can never break a document.
 */
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
export function toWinAnsi(s: string): string {
  return s
    .replace(/[\u00a0\u2007\u2009\u202f]/g, " ")
    .replace(/[^\x20-\x7e¡-ÿ]/g, (c) => (WIN_ANSI_EXTRA.includes(c) ? c : "?"));
}
