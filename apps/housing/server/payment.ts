import "server-only";

/**
 * Where tenants send rent by Mobile Money (D-052). From the environment so staging and
 * production can differ; shown on the order page in the visitor's language.
 */
export function momoAccount(): { number: string; name: string } | null {
  const number = process.env.MOMO_NUMBER?.trim();
  const name = process.env.MOMO_ACCOUNT_NAME?.trim();
  return number && name ? { number, name } : null;
}
