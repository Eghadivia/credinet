import { toast } from "sonner";

import { getApiBaseUrl } from "@/lib/api/get-api-url";
import {
  LAST_ACTIVITY_STORAGE_KEY,
  clearClientAuthSession,
  isPaymentReturnPath,
  redirectToLoginAfterAuthFailure,
} from "@/lib/auth/clear-client-session";
import { getBrowserAuthToken } from "@/lib/auth/get-browser-auth-token";
import { AUTH_ROUTES } from "@/lib/auth/guest-routes";

export const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour
const ACTIVITY_WRITE_THROTTLE_MS = 5_000;
const LOGOUT_REQUEST_TIMEOUT_MS = 1_500;

const USER_ACTIVITY_EVENTS = [
  "pointerdown",
  "keydown",
  "scroll",
  "touchstart",
  "mousemove",
  "wheel",
] as const;

let lastActivityMemory: number | null = null;
let lastThrottleWriteAt = 0;
let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
let inactivityLogoutInFlight: Promise<void> | null = null;
let activeMonitorCount = 0;
let listenersAttached = false;
let resumeCallback: (() => void) | null = null;

function isOnExcludedPath(pathname: string): boolean {
  if (isPaymentReturnPath(pathname)) return true;
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function getLastActivityAt(): number | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        lastActivityMemory = parsed;
        return parsed;
      }
    }
  } catch {
    /* ignore storage errors */
  }

  return lastActivityMemory;
}

export function isUserInactiveForTooLong(now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  if (!getBrowserAuthToken()) return false;

  const lastActivity = getLastActivityAt();
  if (lastActivity === null) return false;

  return now - lastActivity >= INACTIVITY_TIMEOUT_MS;
}

export function getRemainingInactivityMs(now = Date.now()): number {
  const lastActivity = getLastActivityAt();
  if (lastActivity === null) return INACTIVITY_TIMEOUT_MS;
  return Math.max(INACTIVITY_TIMEOUT_MS - (now - lastActivity), 0);
}

function clearInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

export function scheduleInactivityCheck() {
  if (typeof window === "undefined") return;
  clearInactivityTimer();

  if (!getBrowserAuthToken()) return;
  if (isOnExcludedPath(window.location.pathname)) return;

  const delay = getRemainingInactivityMs();
  inactivityTimer = setTimeout(() => {
    if (isUserInactiveForTooLong()) {
      void performInactivityLogout();
    } else {
      scheduleInactivityCheck();
    }
  }, delay);
}

function writeLastActivity(timestamp: number) {
  lastActivityMemory = timestamp;
  lastThrottleWriteAt = timestamp;

  try {
    localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(timestamp));
  } catch {
    /* ignore storage errors */
  }
}

export function recordUserActivity(options?: {
  force?: boolean;
  timestamp?: number;
}) {
  if (typeof window === "undefined") return;
  if (!getBrowserAuthToken()) return;

  const now = options?.timestamp ?? Date.now();
  if (!options?.force && now - lastThrottleWriteAt < ACTIVITY_WRITE_THROTTLE_MS) {
    return;
  }

  writeLastActivity(now);
  scheduleInactivityCheck();
}

function ensureSessionActivityInitialized() {
  if (typeof window === "undefined") return;
  if (!getBrowserAuthToken()) return;
  if (getLastActivityAt() === null) {
    writeLastActivity(Date.now());
  }
}

export async function performInactivityLogout(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!getBrowserAuthToken()) {
    clearInactivityTimer();
    return;
  }
  if (isOnExcludedPath(window.location.pathname)) {
    clearClientAuthSession();
    clearInactivityTimer();
    return;
  }
  if (inactivityLogoutInFlight) {
    await inactivityLogoutInFlight;
    return;
  }

  inactivityLogoutInFlight = (async () => {
    clearInactivityTimer();
    const token = getBrowserAuthToken();

    try {
      const base = getApiBaseUrl();
      if (base) {
        const controller = new AbortController();
        const timeout = setTimeout(
          () => controller.abort(),
          LOGOUT_REQUEST_TIMEOUT_MS,
        );
        try {
          await fetch(`${base.replace(/\/$/, "")}/auth/logout`, {
            method: "POST",
            credentials: "include",
            keepalive: true,
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });
        } finally {
          clearTimeout(timeout);
        }
      }
    } catch {
      /* session may already be invalid or unreachable */
    }

    toast.error("Session expired due to 1 hour of inactivity. Please sign in again.");
    redirectToLoginAfterAuthFailure("/login?force=1");
  })();

  try {
    await inactivityLogoutInFlight;
  } finally {
    inactivityLogoutInFlight = null;
  }
}

function handleUserInteraction() {
  if (!getBrowserAuthToken()) return;

  if (isUserInactiveForTooLong()) {
    void performInactivityLogout();
    return;
  }

  recordUserActivity();
}

function handleResumeCheck() {
  if (!getBrowserAuthToken()) {
    clearInactivityTimer();
    return;
  }

  if (isUserInactiveForTooLong()) {
    void performInactivityLogout();
    return;
  }

  ensureSessionActivityInitialized();
  scheduleInactivityCheck();
  resumeCallback?.();
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible") {
    handleResumeCheck();
  }
}

function handleStorageSync(event: StorageEvent) {
  if (event.key === LAST_ACTIVITY_STORAGE_KEY && event.newValue) {
    const parsed = Number(event.newValue);
    if (Number.isFinite(parsed) && parsed > 0) {
      lastActivityMemory = parsed;
      lastThrottleWriteAt = parsed;
      scheduleInactivityCheck();
    }
    return;
  }

  if (event.key === "token" && !event.newValue) {
    clearInactivityTimer();
    redirectToLoginAfterAuthFailure("/login?force=1");
  }
}

function handleActivityResetEvent() {
  lastActivityMemory = getLastActivityAt();
  lastThrottleWriteAt = lastActivityMemory ?? 0;
  scheduleInactivityCheck();
}

function attachListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  for (const eventName of USER_ACTIVITY_EVENTS) {
    window.addEventListener(eventName, handleUserInteraction, { passive: true });
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("focus", handleResumeCheck);
  window.addEventListener("pageshow", handleResumeCheck);
  window.addEventListener("storage", handleStorageSync);
  window.addEventListener("credinet:activity-reset", handleActivityResetEvent);
}

function detachListeners() {
  if (!listenersAttached || typeof window === "undefined") return;
  listenersAttached = false;

  for (const eventName of USER_ACTIVITY_EVENTS) {
    window.removeEventListener(eventName, handleUserInteraction);
  }
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  window.removeEventListener("focus", handleResumeCheck);
  window.removeEventListener("pageshow", handleResumeCheck);
  window.removeEventListener("storage", handleStorageSync);
  window.removeEventListener("credinet:activity-reset", handleActivityResetEvent);
  clearInactivityTimer();
}

/**
 * Starts monitoring user activity for the 1-hour inactivity timeout and
 * coordinates token refresh resume when the user returns while active.
 */
export function startInactivitySessionMonitor(options?: {
  onResumeActiveSession?: () => void;
}): () => void {
  if (typeof window === "undefined") return () => {};

  if (options?.onResumeActiveSession) {
    resumeCallback = options.onResumeActiveSession;
  }

  activeMonitorCount += 1;
  attachListeners();
  handleResumeCheck();

  return () => {
    activeMonitorCount = Math.max(activeMonitorCount - 1, 0);
    if (activeMonitorCount === 0) {
      detachListeners();
      resumeCallback = null;
    }
  };
}
