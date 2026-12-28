"use client";

import BfcacheReload from "@/components/auth/bfcache-reload";
import SessionRefreshBootstrap from "@/components/auth/session-refresh-bootstrap";

export default function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BfcacheReload />
      <SessionRefreshBootstrap />
      {children}
    </>
  );
}
