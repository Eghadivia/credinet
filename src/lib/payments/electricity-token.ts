export type ElectricityDetails = {
  token: string | null;
  units: string | null;
  meterNumber: string | null;
  customerName: string | null;
  customerAddress: string | null;
};

const RECEIPT_CACHE_PREFIX = "credinet_elec_receipt_";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function collectCandidateRecords(sources: unknown[]): Record<string, unknown>[] {
  const records: Record<string, unknown>[] = [];
  const seen = new Set<Record<string, unknown>>();

  const visit = (node: unknown, depth: number) => {
    if (depth > 3) return;
    const rec = asRecord(node);
    if (!rec || seen.has(rec)) return;
    seen.add(rec);
    records.push(rec);

    for (const key of [
      "data",
      "metadata",
      "providerResponse",
      "provider_response",
      "receipt",
      "transaction",
    ]) {
      if (key in rec) {
        visit(rec[key], depth + 1);
      }
    }
  };

  for (const source of sources) {
    visit(source, 0);
  }

  return records;
}

function pickString(
  records: Record<string, unknown>[],
  keys: string[],
): string | null {
  for (const rec of records) {
    for (const key of keys) {
      const val = rec[key];
      if (typeof val === "string" && val.trim() !== "") {
        return val.trim();
      }
      if (typeof val === "number" && Number.isFinite(val)) {
        return String(val);
      }
    }
  }
  return null;
}

function isLegacyTokenInUnits(rawUnits: string): boolean {
  const trimmed = rawUnits.trim();
  return (
    /^TOKEN\b/i.test(trimmed) ||
    trimmed.replace(/\D/g, "").length >= 16
  );
}

/**
 * Extracts electricity token, units, meter number, and customer metadata
 * across backend transaction DTOs, verify responses, and provider payloads.
 */
export function extractElectricityDetails(
  ...sources: unknown[]
): ElectricityDetails {
  const records = collectCandidateRecords(sources);

  const explicitToken = pickString(records, [
    "token",
    "meterToken",
    "meter_token",
    "electricityToken",
    "electricity_token",
    "purchasedCode",
    "purchased_code",
    "pin",
  ]);

  const rawUnits = pickString(records, ["units", "meterUnits", "meter_units"]);

  let token = explicitToken
    ? explicitToken.replace(/^TOKEN\s+/i, "").trim()
    : null;
  let units = rawUnits;

  if (!token && rawUnits && isLegacyTokenInUnits(rawUnits)) {
    token = rawUnits.replace(/^TOKEN\s+/i, "").trim();
    units = null;
  }

  return {
    token: token || null,
    units: units || null,
    meterNumber: pickString(records, [
      "meterNumber",
      "meter_number",
      "accountNumber",
      "account_number",
    ]),
    customerName: pickString(records, [
      "meterCustomerName",
      "customerName",
      "customer_name",
    ]),
    customerAddress: pickString(records, [
      "serviceAddress",
      "customerAddress",
      "customer_address",
      "meterAddress",
      "meter_address",
    ]),
  };
}

export function cacheElectricityPurchaseReceipt(
  reference: string,
  payload: unknown,
) {
  if (typeof window === "undefined" || !reference.trim()) return;
  try {
    sessionStorage.setItem(
      `${RECEIPT_CACHE_PREFIX}${reference.trim()}`,
      JSON.stringify(payload),
    );
  } catch {
    /* ignore storage errors */
  }
}

export function readCachedElectricityPurchaseReceipt(
  reference: string | null | undefined,
): unknown {
  if (typeof window === "undefined" || !reference?.trim()) return null;
  try {
    const raw = sessionStorage.getItem(
      `${RECEIPT_CACHE_PREFIX}${reference.trim()}`,
    );
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * True when an electricity purchase succeeded but the provider has not
 * delivered the prepaid token yet and the backend is still re-checking.
 */
export function isElectricityTokenPending(
  tx: Record<string, unknown> | null | undefined,
  ...extraSources: unknown[]
): boolean {
  if (!tx) return false;
  if (String(tx.type ?? "").toUpperCase() !== "ELECTRICITY") return false;
  if (String(tx.status ?? "").toUpperCase() !== "SUCCESS") return false;
  if (!tx.awaitingProviderFinal) return false;
  const usedFor = String(tx.paymentUsedFor ?? "").toLowerCase();
  if (usedFor === "debt" || tx.isDebtPayment) return false;
  return !extractElectricityDetails(tx, ...extraSources).token;
}
