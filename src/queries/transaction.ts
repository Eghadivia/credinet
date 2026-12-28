// hooks/use-transactions.ts
import {
  fetchUserTransactions,
  type GetTransactionsParams,
} from '@/services/transactions.api';
import { useQuery } from '@tanstack/react-query';

export function useTransactions(params: GetTransactionsParams = {}) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => fetchUserTransactions(params),
  });
}