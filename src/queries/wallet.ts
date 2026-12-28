import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchWallet,
  fetchWalletLedger,
  submitWalletKyc,
  simulateWalletFunding,
} from "@/services/wallet.api";

export function useWallet() {
  return useQuery({
    queryKey: ["wallet"],
    queryFn: fetchWallet,
  });
}

export function useWalletLedger(page = 1, limit = 10) {
  return useQuery({
    queryKey: ["wallet-ledger", page, limit],
    queryFn: () => fetchWalletLedger(page, limit),
    placeholderData: (previous) => previous,
  });
}

export function useWalletKyc() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: submitWalletKyc,
    onSuccess: (data) => {
      client.setQueryData(["wallet"], data);
      void client.invalidateQueries({ queryKey: ["wallet"] });
    },
  });
}

export function useSimulateWalletFunding() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: simulateWalletFunding,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["wallet"] });
      void client.invalidateQueries({ queryKey: ["wallet-ledger"] });
    },
  });
}
