import type { Db } from "@techverse/platform-db";

/** Remember the language a person reads in, for notifications sent by the worker (D-068). */
export async function saveUserLocale(db: Db, userId: string, locale: "en" | "fr") {
  await db.user.updateMany({ where: { id: userId, NOT: { locale } }, data: { locale } });
}

/** On sign-in: keep the language they were browsing in, unless they already chose one. */
export async function rememberLocaleIfUnset(db: Db, userId: string, locale: "en" | "fr") {
  await db.user.updateMany({ where: { id: userId, locale: null }, data: { locale } });
}
