import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic gate: no session cookie on a protected path → sign-in. It only
 * checks that a cookie exists; pages and domain policies do the real checks.
 */
const PROTECTED: string[] = ["/account", "/tenant", "/admin", "/creator", "/welcome"];
const OPEN = [
  "/sign-in",
  "/sign-up",
  "/two-factor",
  "/forgot-password",
  "/reset-password",
  "/no-access",
  "/design",
  "/api/auth",
  "/api/locale",
];

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (OPEN.some((p) => path === p || path.startsWith(p + "/"))) return NextResponse.next();
  const guarded = PROTECTED.some((p) =>
    p === "/" ? true : path === p || path.startsWith(p + "/"),
  );
  if (!guarded) return NextResponse.next();
  if (getSessionCookie(req, { cookiePrefix: "tgh" })) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = `?next=${encodeURIComponent(path)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/|assets/|icons/|favicon|sw\\.js$|offline\\.html$|manifest\\.webmanifest$|.*\\.(?:png|jpg|jpeg|svg|webp|ico|json|txt)$).*)",
  ],
};
