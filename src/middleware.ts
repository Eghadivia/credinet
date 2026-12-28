import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { decodeJwtPayload } from "@/lib/auth/jwt-payload";
import {
  extractRolesFromJwtPayload,
  getPostLoginPath,
  isAdminPortalRole,
} from "@/lib/auth/post-login-path";
import {
  AUTH_ROUTES,
  isGuestOnlyPath,
  isProtectedAppPath,
} from "@/lib/auth/guest-routes";
import { hasPaymentGatewayReturnParams } from "@/lib/payments/payment-return-params";

function base64UrlDecodeToString(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);
  return Buffer.from(padded, "base64").toString("utf8");
}

function isTokenValid(token: string | undefined): boolean {
  if (!token) return false;

  const parts = token.split(".");
  // Opaque / dummy tokens must NOT count as a session here.
  if (parts.length !== 3) return false;

  try {
    const payload = JSON.parse(base64UrlDecodeToString(parts[1]));
    if (!payload?.exp) return false;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function isAdminAccessToken(token: string | undefined): boolean {
  if (!isTokenValid(token) || !token) return false;
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (payload.type !== "access") return false;
  return extractRolesFromJwtPayload(payload).some(isAdminPortalRole);
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const inviteMatch = pathname.match(/^\/admin\/invitation\/([^/]+)$/);
  if (inviteMatch) {
    return NextResponse.redirect(
      new URL(`/admin-invitation/${inviteMatch[1]}`, request.url),
    );
  }

  // Flutterwave return is a cookie-less GET. Never send it to /login.
  if (
    hasPaymentGatewayReturnParams(request.nextUrl.searchParams) &&
    pathname !== "/payment-success"
  ) {
    const dest = request.nextUrl.clone();
    dest.pathname = "/payment-success";
    return NextResponse.redirect(dest);
  }

  const token =
    request.cookies.get("accessToken")?.value ??
    request.cookies.get("token")?.value;
  const isValid = isTokenValid(token);

  // Invite OTP must stay on this screen until the code creates an admin token.
  if (
    pathname === "/verify-otp" &&
    request.nextUrl.searchParams.get("type") === "admin"
  ) {
    return NextResponse.next();
  }

  if (isAdminPath(pathname)) {
    if (!isValid) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    if (!isAdminAccessToken(token)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  const forceAuthScreen =
    request.nextUrl.searchParams.get("force") === "1";

  // Allow forced auth screens after logout / session expiry.
  if (
    forceAuthScreen &&
    AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
  ) {
    return NextResponse.next();
  }

  // Logged-in users cannot open guest auth pages (login, signup, etc.).
  if (isValid && isGuestOnlyPath(pathname)) {
    const dest = getPostLoginPath(null, token);
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // Guests cannot open protected app routes.
  if (!isValid && isProtectedAppPath(pathname)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const response = NextResponse.next();

  if (isProtectedAppPath(pathname)) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/home-2",
    "/main",
    "/services",
    "/how-it-works",
    "/security",
    "/faq",
    "/dashboard/:path*",
    "/wallet",
    "/wallet/:path*",
    "/payments/:path*",
    "/transaction-history/:path*",
    "/settings/:path*",
    "/payment-success",
    "/admin",
    "/admin/:path*",
    "/login",
    "/signup",
    "/forgot-password",
    "/verify-otp",
    "/reset-password",
  ],
};
