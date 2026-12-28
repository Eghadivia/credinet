/** Flutterwave / Paystack append these when returning from checkout. */
export function hasPaymentGatewayReturnParams(
  search: { get(name: string): string | null },
): boolean {
  return Boolean(
    search.get("tx_ref")?.trim() ||
      search.get("transaction_id")?.trim() ||
      search.get("trxref")?.trim() ||
      search.get("reference")?.trim(),
  );
}

export function paymentSuccessHrefFromSearch(search: URLSearchParams): string {
  return `/payment-success?${search.toString()}`;
}
