"use client";

import { Suspense } from "react";
import GuestRouteBlocker from "@/components/auth/guest-route-blocker";

export default function AppGuards({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <GuestRouteBlocker />
      </Suspense>
      {children}
    </>
  );
}
