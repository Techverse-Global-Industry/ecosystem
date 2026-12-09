/** Only same-site relative paths are allowed as post-sign-in destinations (no open redirects). */
export function safeNext(next: string | undefined, fallback = "/continue"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next;
}
