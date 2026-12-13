/**
 * Currency conversion for payers who send another currency (D-071). Exact decimal
 * arithmetic with bigints: no floating-point rounding on money.
 */

const scaled = (v: string, places: number): bigint => {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(v.trim());
  if (!m) throw new Error(`Not a decimal number: ${v}`);
  const frac = (m[2] ?? "").padEnd(places, "0");
  if (frac.length > places) throw new Error(`Too many decimal places in ${v}`);
  return BigInt(m[1]!) * 10n ** BigInt(places) + BigInt(frac || "0");
};

/**
 * How much to send in the other currency for `amount` at `rate` (other units per
 * 1 unit of `amount`), rounded UP to a whole unit so the business never receives
 * less than the price. e.g. 15000 FCFA × 2.65 = "39750".
 */
export function convertUp(amount: string, rate: string): string {
  const product = scaled(amount, 2) * scaled(rate, 6); // scale 10^8
  const unit = 10n ** 8n;
  const whole = product / unit + (product % unit === 0n ? 0n : 1n);
  return whole.toString();
}

/** True when `paid` (whole units, other currency) covers `amount` at `rate`. */
export function coversAmount(paid: string, amount: string, rate: string): boolean {
  return scaled(paid, 2) >= scaled(convertUp(amount, rate), 2);
}
