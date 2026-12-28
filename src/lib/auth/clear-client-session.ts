import Cookies from "js-cookie";

import { setAccessToken } from "@/lib/api/access-token-store";
import { clearScheduledAccessTokenRefresh } from "@/lib/auth/schedule-access-token-refresh";

export const LAST_ACTIVITY_STORAGE_KEY = "credinet_last_activity_at";

export type ClientAuthSessionMeta = {
  accessTokenCreatedAt?: string;
  accessTokenExpiresAt?: string;
  refreshTokenCreatedAt?: string;
  refreshTokenExpiresAt?: string;
};

export type PersistClientAuthSessionOptions = {
  resetActivity?: boolean;
};

function authCookieDomain(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const host = window.location.hostname;
  if (host === "credinet.net" || host.endsWith(".credinet.net")) {
    return ".credinet.net";
  }
  return undefined;
}

function authCookieOptions() {
  const secure = window.location.protocol === "https:";
  const domain = authCookieDomain();
  return {
    sameSite: "lax" as const,
    secure,
    path: "/",
    ...(domain ? { domain } : {}),
  };
}

function persistSessionMeta(meta?: ClientAuthSessionMeta) {
  if (!meta || typeof window === "undefined") return;

  const entries: [keyof ClientAuthSessionMeta, string][] = [
    ["accessTokenCreatedAt", meta.accessTokenCreatedAt ?? ""],
    ["accessTokenExpiresAt", meta.accessTokenExpiresAt ?? ""],
    ["refreshTokenCreatedAt", meta.refreshTokenCreatedAt ?? ""],
    ["refreshTokenExpiresAt", meta.refreshTokenExpiresAt ?? ""],
  ];

  for (const [key, value] of entries) {
    if (value) {
      localStorage.setItem(key, value);
    } else {
      localStorage.removeItem(key);
    }
  }
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const rt = localStorage.getItem("refreshToken")?.trim();
    if (rt) return rt;
  } catch {
    /* ignore */
  }
  const fromCookie = Cookies.get("refreshToken")?.trim();
  if (fromCookie) return fromCookie;
  return null;
}

/**
 * Persists the access token everywhere the HTTP client looks:
 * `localStorage.token`, `accessToken` + `token` cookies, and in-memory store.
 * Also persists refresh token as fallback when cross-site cookies are blocked.
 */
export function persistClientAuthSession(
  accessToken: string,
  meta?: ClientAuthSessionMeta,
  refreshToken?: string,
  options?: PersistClientAuthSessionOptions,
) {
  if (typeof window === "undefined") return;
  const t = accessToken.trim();
  if (!t) return;

  localStorage.setItem("token", t);
  setAccessToken(t);
  persistSessionMeta(meta);

  try {
    const hasActivity = Boolean(localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY));
    if (options?.resetActivity || !hasActivity) {
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(Date.now()));
      window.dispatchEvent(new Event("credinet:activity-reset"));
    }
  } catch {
    /* ignore */
  }

  const cookieOpts = authCookieOptions();
  Cookies.set("accessToken", t, cookieOpts);
  Cookies.set("token", t, cookieOpts);

  if (refreshToken?.trim()) {
    const rt = refreshToken.trim();
    localStorage.setItem("refreshToken", rt);
    Cookies.set("refreshToken", rt, cookieOpts);
  }
}

/** Clears tokens readable from the browser. */
export function clearClientAuthSession() {
  if (typeof window === "undefined") return;
  clearScheduledAccessTokenRefresh();
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("accessTokenCreatedAt");
    localStorage.removeItem("accessTokenExpiresAt");
    localStorage.removeItem("refreshTokenCreatedAt");
    localStorage.removeItem("refreshTokenExpiresAt");
    localStorage.removeItem("credinet_admin_mock_role");
    localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
  } catch {
    /* ignore */
  }

  const cookieOpts = authCookieOptions();
  Cookies.remove("accessToken", cookieOpts);
  Cookies.remove("token", cookieOpts);
  Cookies.remove("refreshToken", cookieOpts);

  Cookies.remove("accessToken", { path: "/" });
  Cookies.remove("token", { path: "/" });
  Cookies.remove("refreshToken", { path: "/" });
  Cookies.remove("accessToken", { path: "/", domain: ".credinet.net" });
  Cookies.remove("token", { path: "/", domain: ".credinet.net" });
  Cookies.remove("refreshToken", { path: "/", domain: ".credinet.net" });

  setAccessToken(null);
}

let authFailureRedirectScheduled = false;

/** One redirect per page load to avoid refresh storms from parallel 401s. */
export function isPaymentReturnPath(pathname: string): boolean {
  return (
    pathname === "/payment-success" || pathname.startsWith("/payment-success/")
  );
}

export function redirectToLoginAfterAuthFailure(targetPath = "/login?force=1") {
  if (typeof window === "undefined") return;

  const currentPath = window.location.pathname;
  if (isPaymentReturnPath(currentPath)) {
    return;
  }
  if (
    currentPath === "/login" ||
    currentPath === "/signup" ||
    currentPath === "/forgot-password" ||
    currentPath === "/verify-otp" ||
    currentPath === "/reset-password"
  ) {
    clearClientAuthSession();
    return;
  }

  if (authFailureRedirectScheduled) return;
  authFailureRedirectScheduled = true;
  clearClientAuthSession();
  window.location.replace(`${window.location.origin}${targetPath}`);
}
