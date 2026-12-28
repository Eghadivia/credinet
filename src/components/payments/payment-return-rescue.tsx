"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import {
  hasPaymentGatewayReturnParams,
  peekPendingPaymentRef,
  paymentSuccessHrefFromSearch,
} from "@/lib/payments/payment-return";

const RESCUE_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
]);

/**
 * Flutterwave return is a top-level GET. If middleware or hosting drops the
 * user on login/home, send them to the success page with the gateway params
 * (or the reference saved before checkout).
 */
export default function PaymentReturnRescue() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname === "/payment-success" || pathname.startsWith("/payment-success/")) {
      return;
    }

    const search = new URLSearchParams(window.location.search);
    if (hasPaymentGatewayReturnParams(search)) {
      window.location.replace(paymentSuccessHrefFromSearch(search));
      return;
    }

    if (!RESCUE_PATHS.has(pathname)) return;

    const pending = peekPendingPaymentRef();
    if (!pending) return;

    window.location.replace(
      `/payment-success?tx_ref=${encodeURIComponent(pending)}`,
    );
  }, [pathname]);

  return null;
}
