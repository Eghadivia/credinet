/**
 * Dynamically resolves the backend API base URL for dev (localhost vs LAN IP)
 * and production (api.credinet.net fallback).
 * Returns a clean base URL without trailing slash.
 */
export function getApiBaseUrl(): string {
  let envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  // If in browser
  if (typeof window !== "undefined") {
    const currentHost = window.location.hostname;

    // If env URL points to localhost but the page is accessed via LAN IP or hostname (e.g. 192.168.x.x)
    if (
      envUrl &&
      envUrl.includes("localhost") &&
      currentHost !== "localhost" &&
      currentHost !== "127.0.0.1"
    ) {
      envUrl = envUrl.replace("localhost", currentHost);
    }
  }

  // Fallback to production backend URL if env is unconfigured or points to localhost in production mode
  if (
    !envUrl ||
    (process.env.NODE_ENV === "production" && envUrl.includes("localhost"))
  ) {
    envUrl = "https://api.credinet.net";
  }

  return envUrl.replace(/\/$/, "");
}
