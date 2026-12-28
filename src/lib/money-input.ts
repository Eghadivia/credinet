/** Shared payment amount limits and parsing (Naira). */
export const MAX_PAYMENT_AMOUNT = 100_000;
export const MIN_PAYMENT_AMOUNT = 1;

/**
 * Keep only a valid money string: digits + optional `.` + up to 2 decimal digits.
 * Caps the numeric value at `max`.
 */
export function sanitizeMoneyInput(
  raw: string,
  max = MAX_PAYMENT_AMOUNT,
): string {
  let value = raw.replace(/[^\d.]/g, "");

  const firstDot = value.indexOf(".");
  if (firstDot !== -1) {
    value =
      value.slice(0, firstDot + 1) +
      value.slice(firstDot + 1).replace(/\./g, "");
  }

  const [wholePart = "", fractionPart = ""] = value.split(".");
  const fraction = fractionPart.slice(0, 2);
  const hasDot = value.includes(".");

  let normalized = hasDot ? `${wholePart}.${fraction}` : wholePart;

  if (!normalized || normalized === ".") return normalized === "." ? "0." : "";

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) return "";

  if (numeric > max) {
    return String(max);
  }

  return normalized;
}

export function parseMoneyInput(value: string): number {
  if (!value || value === ".") return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatMoneyDisplay(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function isValidPaymentAmount(
  amount: number,
  max = MAX_PAYMENT_AMOUNT,
): boolean {
  if (!Number.isFinite(amount)) return false;
  if (amount < MIN_PAYMENT_AMOUNT) return false;
  if (amount > max) return false;
  // At most 2 decimal places
  return Math.round(amount * 100) / 100 === amount;
}
