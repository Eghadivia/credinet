import {
  fetchCablePlans,
  fetchCableProviders,
  initiateCablePayment,
  validateCable,
} from "@/services/cable.service";
import { useMutation, useQuery } from "@tanstack/react-query";

export function useCableProviders() {
  return useQuery({
    queryKey: ["cable-providers"],
    queryFn: fetchCableProviders,
  });
}

export function useCablePlans(provider?: string, enabled = true) {
  return useQuery({
    queryKey: ["cable-plans", provider],
    queryFn: () => fetchCablePlans(provider!),
    enabled: !!provider && enabled,
  });
}

export function useValidateCable() {
  return useMutation({
    mutationFn: validateCable,
  });
}

export function useInitiateCablePayment() {
  return useMutation({
    mutationFn: initiateCablePayment,
  });
}
