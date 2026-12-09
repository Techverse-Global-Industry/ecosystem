export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  ok?: string;
} | null;

/** Turn domain/zod errors into form state; rethrow anything unexpected. */
export function toFormState(e: unknown): FormState {
  if (e && typeof e === "object" && "issues" in e) {
    const issues = (e as { issues: { path: (string | number)[]; message: string }[] }).issues;
    return {
      fieldErrors: Object.fromEntries(issues.map((i) => [String(i.path[0] ?? "form"), i.message])),
    };
  }
  if (
    e instanceof Error &&
    [
      "ForbiddenError",
      "PropertyError",
      "DomainError",
      "EventError",
      "LedgerError",
      "OpsError",
    ].includes(e.name)
  )
    return { error: e.message };
  throw e;
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const orNull = (v: string) => (v === "" ? null : v);
