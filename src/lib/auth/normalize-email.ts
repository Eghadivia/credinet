/** Normalize email for API payloads so case variants map to one account. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}
