/**
 * Routes that only guests should see.
 * Logged-in users are redirected into the app.
 */
export const AUTH_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
] as const;

/** Public marketing / landing pages */
export const LANDING_ROUTES = [
  "/",
  "/home-2",
  "/main",
  "/services",
  "/how-it-works",
  "/security",
  "/faq",
  "/copy-code",
] as const;

export const GUEST_ONLY_ROUTES = [...AUTH_ROUTES] as const;

export const PROTECTED_APP_ROUTES = [
  "/dashboard",
  "/payments",
  "/wallet",
  "/transaction-history",
  "/settings",
  "/admin",
] as const;

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_ROUTES.some(
    (route) =>
      pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function isProtectedAppPath(pathname: string): boolean {
  if (pathname === "/payments/webhook" || pathname.startsWith("/payments/webhook/")) {
    return false;
  }
  if (pathname === "/payment-success" || pathname.startsWith("/payment-success/")) {
    return false;
  }
  return PROTECTED_APP_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

