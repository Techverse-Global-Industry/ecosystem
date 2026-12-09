import type { Instrumentation } from "next";

/**
 * Server error reporting (spec §42: error monitoring/logging). Each failure is one
 * JSON line in the platform logs, with the digest the user sees on the error page.
 * Query strings, headers and cookies are never logged: they can hold tokens.
 * When an error-tracking service is approved (D-060), forward from here.
 */
export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  const e = err instanceof Error ? (err as Error & { digest?: string }) : new Error(String(err));
  console.error(
    JSON.stringify({
      level: "error",
      app: "management",
      at: new Date().toISOString(),
      message: e.message,
      digest: (e as { digest?: string }).digest,
      method: request.method,
      path: request.path.split("?")[0],
      route: context.routePath,
      routeType: context.routeType,
      stack: e.stack?.split("\n").slice(0, 8).join("\n"),
    }),
  );
};
