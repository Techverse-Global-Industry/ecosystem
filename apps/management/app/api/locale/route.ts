import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE } from "@techverse/ui";
import { saveUserLocale } from "@techverse/platform-auth";
import { currentActor } from "../../../server/auth.ts";
import { db } from "../../../server/db.ts";

/**
 * The EN | FR switch posts here: the choice is kept in a cookie for every visitor,
 * and on the account of a signed-in person so notifications use it too (D-068).
 */
export async function POST(req: NextRequest) {
  // Same-origin only: a cross-site form can't change someone's language.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin)
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { locale?: unknown } | null;
  const locale = body?.locale;
  if (!isLocale(locale)) return NextResponse.json({ error: "unknown locale" }, { status: 400 });
  const actor = await currentActor();
  if (actor.kind === "user") await saveUserLocale(db, actor.userId, locale);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
  });
  return res;
}
