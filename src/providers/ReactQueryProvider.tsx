"use client";

import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SessionRefreshBootstrap from "@/components/auth/session-refresh-bootstrap";

export function ReactQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = React.useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <SessionRefreshBootstrap />
      {children}
    </QueryClientProvider>
  );
}
