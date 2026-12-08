/** Job: process a verified payment-provider webhook idempotently — Phase 2 (provider not chosen). */
export async function processWebhook(): Promise<never> {
  throw new Error("process-webhook is a Phase 2 job");
}
