"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchActiveUtilityProvider,
  type ActiveUtilityProvider,
} from "@/services/utility-provider.api";

export function useActiveUtilityProvider() {
  return useQuery<ActiveUtilityProvider>({
    queryKey: ["utility-provider", "active"],
    queryFn: fetchActiveUtilityProvider,
    staleTime: 60_000,
  });
}
