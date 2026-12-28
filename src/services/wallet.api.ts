import axiosInstance from "@/lib/api/axios-instance";

export type VirtualAccount = {
  provider: string;
  bankName: string;
  acctNum: string;
  acctName: string;
  status: string;
  feeType?: string;
  feeFlat?: number;
  feePercent?: number;
};

export type WalletDto = {
  balance: number;
  kycComplete: boolean;
  hasBvn: boolean;
  bvnLast4: string | null;
  middleName: string | null;
  externalRef: string;
  accounts: VirtualAccount[];
  simulateEnabled?: boolean;
  /** False when this server's payment environment check failed. */
  fundingEnabled?: boolean;
};

export type WalletLedgerRow = {
  id: string;
  transactionId: string | null;
  reference: string | null;
  type: string;
  label: string;
  description: string;
  serviceType: string | null;
  amount: number;
  direction: "credit" | "debit";
  status: string;
  refunded: boolean;
  refundReason: string | null;
  /** CREDIT_FUND that was later reversed: not an available credit. */
  reversed?: boolean;
  reversalLedgerId?: string | null;
  /** On a DEBIT_FUND_REVERSAL row: the CREDIT_FUND row it reverses. */
  reversesLedgerId?: string | null;
  reversalReason?: string | null;
  note: string | null;
  balanceAfter?: number;
  createdAt: string;
};

export type WalletLedgerPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type WalletLedgerResponse = {
  data: WalletLedgerRow[];
  transactions: WalletLedgerRow[];
  pagination: WalletLedgerPagination;
  meta: WalletLedgerPagination;
};

export async function fetchWallet(): Promise<WalletDto> {
  const { data } = await axiosInstance.get<WalletDto>("/wallet");
  return data;
}

/** Balance only. Cheap to poll: the backend reads one row and never calls the payment provider. */
export async function fetchWalletBalance(): Promise<{
  balance: number;
  updatedAt: string | null;
}> {
  const { data } = await axiosInstance.get<{
    balance: number;
    updatedAt: string | null;
  }>("/wallet/balance");
  return data;
}

/**
 * Asks the backend to look for this user's new deposits at VTUGate now,
 * then returns the balance. The backend limits how often it calls VTUGate.
 */
export async function checkWalletFunding(): Promise<{
  checked: boolean;
  credited: number;
  balance: number;
  updatedAt: string | null;
}> {
  const { data } = await axiosInstance.post("/wallet/funding/check");
  return data;
}

export async function fetchWalletLedger(page = 1, limit = 10) {
  const { data } = await axiosInstance.get<WalletLedgerResponse>(
    "/wallet/ledger",
    { params: { page, limit } },
  );
  return data;
}

export async function submitWalletKyc(payload: {
  bvn: string;
  middleName?: string;
  phone?: string;
}): Promise<WalletDto> {
  const { data } = await axiosInstance.post<WalletDto>("/wallet/kyc", payload);
  return data;
}

export async function simulateWalletFunding(amount: number): Promise<WalletDto> {
  const { data } = await axiosInstance.post<WalletDto>(
    "/wallet/simulate-funding",
    { amount },
  );
  return data;
}
