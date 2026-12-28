"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Cookies from "js-cookie";

import { getPostLoginPath } from "@/lib/auth/post-login-path";
import { isGuestOnlyPath } from "@/lib/auth/guest-routes";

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

function goToApp() {
  const dest = getPostLoginPath(null, getSessionToken());
  window.location.replace(dest);
}

/**
 * Global client guard: logged-in users cannot stay on auth/landing pages
 * even when the browser restores them from history/bfcache.
 */
export default function GuestRouteBlocker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const force = searchParams.get("force") === "1";
    if (force) return;
    if (!isGuestOnlyPath(pathname)) return;
    if (!hasClientSession()) return;
    goToApp();
  }, [pathname, searchParams]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const force = searchParams.get("force") === "1";
      if (force) return;
      if (!isGuestOnlyPath(window.location.pathname)) return;
      if (!hasClientSession()) return;
      goToApp();
    };

    const onPopState = () => {
      const force = new URLSearchParams(window.location.search).get("force") === "1";
      if (force) return;
      if (!isGuestOnlyPath(window.location.pathname)) return;
      if (!hasClientSession()) return;
      goToApp();
    };

    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", onPopState);
    };
  }, [searchParams]);

  return null;
}
