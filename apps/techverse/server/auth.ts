import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { nextCookies } from "better-auth/next-js";
import { createAppAuth, getActor } from "@techverse/platform-auth";
import { mailerFromEnv } from "@techverse/platform-notifications";
import { db } from "./db.ts";
import { env, googleSignIn } from "./env.ts";

export const APP = "TECHVERSE" as const;

export const auth = createAppAuth({
  app: APP,
  db,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  google: googleSignIn,
  mailer: mailerFromEnv(),
  plugins: [nextCookies()],
});

/** The signed-in actor for this request (memoised per request). */
export const currentActor = cache(async () => getActor(auth, db, APP, await headers()));
