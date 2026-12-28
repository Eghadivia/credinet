"use client";

import { useEffect } from "react";
import Cookies from "js-cookie";
import { getPostLoginPath } from "@/lib/auth/post-login-path";

function getSessionToken() {
  return (
    Cookies.get("accessToken") ||
    Cookies.get("token") ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null) ||
    null
  );
}

function hasClientSession() {
  const token = getSessionToken();
  if (!token) return false;

  const parts = token.split(".");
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

function redirectIfAuthenticated() {
  if (!hasClientSession()) return;
  const dest = getPostLoginPath(null, getSessionToken());
  window.location.replace(dest);
}

/**
 * Prevents authenticated users from staying on the public landing page
 * when using browser Back (including bfcache restores).
 */
export default function LoggedInHomeRedirect() {
  useEffect(() => {
    redirectIfAuthenticated();

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        redirectIfAuthenticated();
      }
    };

    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return null;
}
