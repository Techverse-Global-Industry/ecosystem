import type { APIRequestContext, BrowserContext } from "@playwright/test";

export const APPS = {
  techverse: process.env.E2E_TECHVERSE_URL ?? "http://localhost:3000",
  housing: process.env.E2E_HOUSING_URL ?? "http://localhost:3001",
  management: process.env.E2E_MANAGEMENT_URL ?? "http://localhost:3002",
} as const;

/** Seed accounts (fictional, example.com). The password comes from the environment, never the code. */
export const PEOPLE = {
  student1: "student1@example.com",
  student2: "student2@example.com",
  tenant1: "tenant1@example.com",
  tenant2: "tenant2@example.com",
  creator: "events1@example.com",
  contentAdmin: "content.admin@example.com",
  housingAdminNo2fa: "housing.ops@example.com",
  mgmtAdminNo2fa: "admin2@example.com",
} as const;

export function password() {
  const p = process.env.SEED_DEFAULT_PASSWORD;
  if (!p) throw new Error("Set SEED_DEFAULT_PASSWORD (the local seed password) to run e2e tests.");
  return p;
}

/** Sign in through the real auth endpoint; the session cookie lands in the browser context. */
export async function signIn(
  ctx: BrowserContext | { request: APIRequestContext },
  app: keyof typeof APPS,
  email: string,
) {
  const base = APPS[app];
  // Each sign-in looks like a different visitor, so the per-address limit (10 a minute,
  // D-031) doesn't trip when the whole suite signs in from one machine.
  const ip = `10.${rnd()}.${rnd()}.${rnd()}`;
  const res = await ctx.request.post(`${base}/api/auth/sign-in/email`, {
    headers: { origin: base, "content-type": "application/json", "x-forwarded-for": ip },
    data: { email, password: password() },
  });
  return res;
}

const rnd = () => Math.floor(Math.random() * 254) + 1;
