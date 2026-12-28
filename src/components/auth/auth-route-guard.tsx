"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Cookies from "js-cookie";

import { getPostLoginPath } from "@/lib/auth/post-login-path";
import {
  hasPaymentGatewayReturnParams,
  peekPendingPaymentRef,
  paymentSuccessHrefFromSearch,
} from "@/lib/payments/payment-return";

const AUTH_ONLY_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
];

function hasClientSession() {
  if (typeof window === "undefined") return false;

  const cookieToken =
    Cookies.get("accessToken") || Cookies.get("token") || "";
  const localToken = localStorage.getItem("token") || "";
  const token = cookieToken || localToken;
  if (!token) return false;

  const parts = token.split(".");
  // Opaque/dummy tokens: treat as session for client redirect only.
  if (parts.length !== 3) return token.length > 10;

  try {
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    if (!payload?.exp) return true;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Keeps authenticated users off auth screens even when the browser
 * restores them from history / bfcache after Back.
 */
export default function AuthRouteGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const force = searchParams.get("force") === "1";
    if (force) return;
    if (pathname === "/verify-otp" && searchParams.get("type") === "admin") return;
    if (!AUTH_ONLY_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
      return;
    }

    if (typeof window !== "undefined") {
      if (hasPaymentGatewayReturnParams(searchParams)) {
        router.replace(paymentSuccessHrefFromSearch(new URLSearchParams(window.location.search)));
        return;
      }
      if (peekPendingPaymentRef()) {
        const pending = peekPendingPaymentRef();
        if (pending) {
          router.replace(`/payment-success?tx_ref=${encodeURIComponent(pending)}`);
          return;
        }
      }
    }

    if (!hasClientSession()) return;

    const token =
      Cookies.get("accessToken") ||
      Cookies.get("token") ||
      localStorage.getItem("token") ||
      null;
    const dest = getPostLoginPath(null, token);
    router.replace(dest);
  }, [pathname, router, searchParams]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const force = searchParams.get("force") === "1";
      if (force) return;
      if (pathname === "/verify-otp" && searchParams.get("type") === "admin") return;
      if (!AUTH_ONLY_ROUTES.includes(pathname)) return;
      if (!hasClientSession()) return;

      const token =
        Cookies.get("accessToken") ||
        Cookies.get("token") ||
        localStorage.getItem("token") ||
        null;
      router.replace(getPostLoginPath(null, token));
    };

    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [pathname, router, searchParams]);

  return <>{children}</>;
}
