"use client";

import { Suspense } from "react";
import AuthRouteGuard from "@/components/auth/auth-route-guard";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AuthRouteGuard>{children}</AuthRouteGuard>
    </Suspense>
  );
}
