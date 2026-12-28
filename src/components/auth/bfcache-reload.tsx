"use client";

import { useEffect } from "react";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import { isTokenValid } from "@/lib/auth/is-token-valid";
import { redirectToLoginAfterAuthFailure } from "@/lib/auth/clear-client-session";

/**
 * Fixes unauthorized access & stale private pages after browser Back/Forward (bfcache)
 * by verifying session token and forcing redirect/refresh when unauthenticated.
 */
export default function BfcacheReload() {
  useEffect(() => {
    const checkAuth = () => {
      if (window.location.pathname.startsWith("/payment-success")) return;
      const token = getBrowserAuthToken();
      if (!isTokenValid(token)) {
        redirectToLoginAfterAuthFailure("/login?force=1");
      }
    };

    checkAuth();

    const onPageShow = (event: PageTransitionEvent) => {
      checkAuth();
      if (event.persisted) {
        window.location.reload();
      }
    };

    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return null;
}
