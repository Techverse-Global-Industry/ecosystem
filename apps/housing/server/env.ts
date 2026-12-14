import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.string().url(),
  /** Google sign-in (D-067): set both to turn it on. */
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
});

/** Blank values (an empty Vercel field) count as "not set". */
const blankAsUnset = (raw: NodeJS.ProcessEnv) =>
  Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined && v.trim() !== ""));

/**
 * `next build` imports every route to collect page data, but runtime secrets aren't
 * needed (and may be absent) then. Validate strictly at runtime; during the build use
 * inert placeholders that are never used to serve a request (the server process
 * re-imports this module and validates the real values).
 */
const BUILD_PLACEHOLDERS = {
  DATABASE_URL: "postgresql://build:build@localhost:5432/build",
  BETTER_AUTH_SECRET: "build-time-placeholder-not-a-real-secret-000000",
  BETTER_AUTH_URL: "http://localhost:3000",
};

function load() {
  const values = blankAsUnset(process.env);
  if (process.env.NEXT_PHASE === "phase-production-build") {
    const parsed = schema.safeParse(values);
    return parsed.success ? parsed.data : schema.parse({ ...values, ...BUILD_PLACEHOLDERS });
  }
  return schema.parse(values);
}

/** Validated server environment. Fails fast at startup instead of at the first request. */
export const env = load();

export const googleSignIn =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
    : undefined;
