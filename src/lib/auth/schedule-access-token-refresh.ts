import axios from "axios";

import { getApiBaseUrl } from "@/lib/api/get-api-url";
import {
  getStoredRefreshToken,
  persistClientAuthSession,
  redirectToLoginAfterAuthFailure,
  type ClientAuthSessionMeta,
} from "@/lib/auth/clear-client-session";
import { extractAccessTokenFromLoginPayload } from "@/lib/auth/extract-login-token";
import { extractAuthTokenMeta } from "@/lib/auth/extract-token-meta";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import { isProtectedAppPath } from "@/lib/auth/guest-routes";
import { decodeJwtPayload } from "@/lib/auth/jwt-payload";
import {
  isUserInactiveForTooLong,
  performInactivityLogout,
} from "@/lib/auth/session-activity";

const REFRESH_PATH = "/auth/refresh";
const REFRESH_BUFFER_MS = 15_000;

let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let refreshInFlight: Promise<string> | null = null;

export function clearScheduledAccessTokenRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

export class InactivityExpiredError extends Error {
  constructor() {
    super("Session expired due to inactivity");
    this.name = "InactivityExpiredError";
  }
}

function getAccessTokenExpiryMs(meta?: ClientAuthSessionMeta): number | null {
  const expiresAt =
    meta?.accessTokenExpiresAt ||
    (typeof window !== "undefined"
      ? localStorage.getItem("accessTokenExpiresAt")
      : null) ||
    undefined;

  if (expiresAt) {
    const parsed = new Date(expiresAt).getTime();
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  const token = getBrowserAuthToken();
  if (!token) return null;

  const payload = decodeJwtPayload(token);
  if (typeof payload?.exp === "number" && Number.isFinite(payload.exp)) {
    return payload.exp * 1000;
  }

  return null;
}

/**
 * Single-flight access token refresh shared across proactive timers and
 * Axios 401 interceptors. Refuses to refresh if the user has been inactive
 * for 1 hour or longer.
 */
export async function refreshAccessToken(): Promise<string> {
  if (typeof window !== "undefined" && isUserInactiveForTooLong()) {
    await performInactivityLogout();
    throw new InactivityExpiredError();
  }

  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const base = getApiBaseUrl();
    if (!base) {
      throw new Error("API base URL is not configured");
    }

    const refreshUrl = `${base.replace(/\/$/, "")}${REFRESH_PATH}`;
    const storedRefreshToken = getStoredRefreshToken();
    const res = await axios.post(
      refreshUrl,
      { refreshToken: storedRefreshToken || undefined },
      { withCredentials: true },
    );

    const accessToken = extractAccessTokenFromLoginPayload(res.data);
    if (!accessToken) {
      throw new Error("Refresh response missing access token");
    }

    const meta = extractAuthTokenMeta(res.data);
    const newRefreshToken =
      (typeof res.data?.refreshToken === "string" &&
        res.data.refreshToken.trim()) ||
      storedRefreshToken ||
      undefined;

    persistClientAuthSession(accessToken, meta, newRefreshToken);
    scheduleAccessTokenRefresh(meta);

    return accessToken;
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

function handleProactiveRefreshFailure(err: unknown) {
  clearScheduledAccessTokenRefresh();
  if (err instanceof InactivityExpiredError) return;

  if (
    axios.isAxiosError(err) &&
    (err.response?.status === 401 || err.response?.status === 403) &&
    typeof window !== "undefined" &&
    isProtectedAppPath(window.location.pathname)
  ) {
    redirectToLoginAfterAuthFailure("/login?force=1");
  }
}

export function scheduleAccessTokenRefresh(meta?: ClientAuthSessionMeta) {
  if (typeof window === "undefined") return;

  clearScheduledAccessTokenRefresh();

  if (!getBrowserAuthToken()) return;
  if (isUserInactiveForTooLong()) {
    void performInactivityLogout();
    return;
  }

  const expiryMs = getAccessTokenExpiryMs(meta);
  if (!expiryMs) return;

  const refreshAt = expiryMs - REFRESH_BUFFER_MS;
  const delay = Math.max(refreshAt - Date.now(), 0);

  refreshTimer = setTimeout(() => {
    if (!getBrowserAuthToken()) {
      clearScheduledAccessTokenRefresh();
      return;
    }
    if (isUserInactiveForTooLong()) {
      void performInactivityLogout();
      return;
    }

    void refreshAccessToken().catch(handleProactiveRefreshFailure);
  }, delay);
}

/** Resume proactive refresh after a full page reload or tab resume when active. */
export function resumeAccessTokenRefreshIfNeeded() {
  if (typeof window === "undefined") return;

  if (!getBrowserAuthToken()) {
    clearScheduledAccessTokenRefresh();
    return;
  }

  if (isUserInactiveForTooLong()) {
    void performInactivityLogout();
    return;
  }

  const expiryMs = getAccessTokenExpiryMs();
  if (!expiryMs) return;

  if (expiryMs - REFRESH_BUFFER_MS <= Date.now()) {
    void refreshAccessToken().catch(handleProactiveRefreshFailure);
    return;
  }

  scheduleAccessTokenRefresh();
}
