import authApi from "@/lib/api/instance/authApi";
import type { WalletLedgerResponse } from "@/services/wallet.api";

export type FundingEventStatus =
  "CREDITED" | "QUARANTINED" | "FOREIGN" | "REJECTED" | "REVERSED";

export type AdminFundingEvent = {
  id: string;
  provider: string;
  providerRef: string;
  environment: "DEVELOPMENT" | "PRODUCTION" | "LEGACY";
  status: FundingEventStatus;
  source: "WEBHOOK" | "RECONCILE" | "LEDGER_BACKFILL";
  reason: string | null;
  externalRef: string | null;
  amount: number;
  receivingAccount: string | null;
  providerDate: string | null;
  walletId: string | null;
  userId: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export type AdminFundingEventList = {
  data: AdminFundingEvent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export async function fetchAdminUserWalletLedger(
  userId: string,
  page = 1,
  limit = 20,
) {
  const { data } = await authApi.get<WalletLedgerResponse>(
    `/admin/users/${encodeURIComponent(userId)}/wallet-ledger`,
    { params: { page, limit }, withCredentials: true },
  );
  return data;
}

export async function fetchAdminFundingEvents(params: {
  userId?: string;
  status?: FundingEventStatus;
  page?: number;
  limit?: number;
}) {
  const { data } = await authApi.get<AdminFundingEventList>(
    "/admin/wallet/funding-events",
    {
      params,
      withCredentials: true,
    },
  );
  return data;
}

export type AdminWalletFundingStatus = {
  walletId: string | null;
  externalRef: string | null;
  externalRefOrigin: "ISSUED" | "RECOVERED" | "VERIFIED" | null;
  externalRefLinkedAt: string | null;
  heldDeposits: number;
  funding: { enabled: boolean; environment: string | null; problems: string[] };
};

export async function fetchAdminUserWalletFunding(userId: string) {
  const { data } = await authApi.get<AdminWalletFundingStatus>(
    `/admin/users/${encodeURIComponent(userId)}/wallet-funding`,
    { withCredentials: true },
  );
  return data;
}

/** SUPER_ADMIN: future deposits to this wallet's VTUGate account credit automatically. */
export async function verifyAdminWalletFundingOwnership(walletId: string) {
  const { data } = await authApi.post(
    `/admin/wallets/${encodeURIComponent(walletId)}/verify-funding-ownership`,
    {},
    { withCredentials: true },
  );
  return data;
}

/** SUPER_ADMIN: credit one held (QUARANTINED) deposit. Can only succeed once. */
export async function releaseAdminFundingEvent(eventId: string) {
  const { data } = await authApi.post<{ credited: boolean; balance: number }>(
    `/admin/wallet/funding-events/${encodeURIComponent(eventId)}/release`,
    {},
    { withCredentials: true },
  );
  return data;
}
