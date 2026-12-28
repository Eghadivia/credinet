import { persistClientAuthSession, getStoredRefreshToken } from "@/lib/auth/clear-client-session";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";

export {
  hasPaymentGatewayReturnParams,
  paymentSuccessHrefFromSearch,
} from "@/lib/payments/payment-return-params";

const PENDING_REF_KEY = "credinet_pending_payment_ref";
const PENDING_AT_KEY = "credinet_pending_payment_at";
const PENDING_TTL_MS = 45 * 60 * 1000;

export function getPaymentCallbackUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}/payment-success`;
}

export function withPaymentCallback<T extends object>(payload: T): T & {
  callbackUrl?: string;
} {
  const callbackUrl = getPaymentCallbackUrl();
  return callbackUrl ? { ...payload, callbackUrl } : payload;
}

export function markPendingPaymentReturn(reference?: string) {
  if (typeof window === "undefined") return;
  const ref = String(reference || "").trim();
  if (!ref) return;
  try {
    sessionStorage.setItem(PENDING_REF_KEY, ref);
    sessionStorage.setItem(PENDING_AT_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function peekPendingPaymentRef(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const ref = sessionStorage.getItem(PENDING_REF_KEY)?.trim() || "";
    const at = Number(sessionStorage.getItem(PENDING_AT_KEY) || "0");
    if (!ref || !at || Date.now() - at > PENDING_TTL_MS) {
      return null;
    }
    return ref;
  } catch {
    return null;
  }
}

export function clearPendingPaymentReturn() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_REF_KEY);
    sessionStorage.removeItem(PENDING_AT_KEY);
  } catch {
    /* ignore */
  }
}

export function goToPurchaseResult(reference?: string) {
  const ref = String(reference || "").trim();
  if (!ref) return;
  markPendingPaymentReturn(ref);
  window.location.assign(
    `/payment-success?reference=${encodeURIComponent(ref)}`,
  );
}

export function isWalletFundingError(error: unknown): boolean {
  const data = (error as { response?: { data?: { code?: string } } })
    ?.response?.data;
  return (
    data?.code === "WALLET_INSUFFICIENT" ||
    data?.code === "WALLET_KYC_REQUIRED"
  );
}

export function redirectToFundWallet() {
  window.location.assign("/wallet?reason=insufficient");
}

export function goToPaymentCheckout(paymentUrl: string, reference?: string) {
  if (paymentUrl?.startsWith("http")) {
    markPendingPaymentReturn(reference);
    const token = getBrowserAuthToken();
    if (token) {
      persistClientAuthSession(
        token,
        undefined,
        getStoredRefreshToken() || undefined,
        { resetActivity: true },
      );
    }
    window.location.assign(paymentUrl);
    return;
  }
  goToPurchaseResult(reference || paymentUrl);
}

export function continueAfterPurchaseInit(res: {
  paymentUrl?: string | null;
  authorization_url?: string | null;
  reference?: string;
  batchReference?: string | null;
}) {
  const url = String(res.paymentUrl || res.authorization_url || "").trim();
  const ref = res.batchReference || res.reference;
  if (url.startsWith("http")) {
    goToPaymentCheckout(url, ref);
    return;
  }
  goToPurchaseResult(ref);
}
