"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Copy, Loader2, Wallet } from "lucide-react";
import DashboardNav, { CN } from "@/features/dashboard-nav/dashboard-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { useWallet, useWalletKyc, useWalletLedger, useSimulateWalletFunding } from "@/queries/wallet";
import {
  checkWalletFunding,
  fetchWalletBalance,
  type WalletDto,
} from "@/services/wallet.api";
import { useCurrentUser } from "@/queries/auth";
import {
  formatNaira,
  fundingFeeBadge,
  fundingFeeDeduction,
} from "@/lib/wallet/funding-fee";
import { formatLagosDateTime } from "@/lib/time/lagos";

export default function WalletPageView() {
  const [finishing, setFinishing] = useState(false);
  const { data: user } = useCurrentUser();
  const { data: wallet, isLoading } = useWallet();
  const [ledgerPage, setLedgerPage] = useState(1);
  const ledgerQuery = useWalletLedger(ledgerPage, 10);
  const kycMutation = useWalletKyc();
  const simulateMutation = useSimulateWalletFunding();
  const [bvn, setBvn] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [phone, setPhone] = useState("");
  const [testAmount, setTestAmount] = useState("5000");
  const [transferAmount, setTransferAmount] = useState("5000");
  const sendAmount = Number(transferAmount);

  useEffect(() => {
    if (user?.phone && !phone) {
      setPhone(String(user.phone).replace(/\D/g, ""));
    }
  }, [user?.phone, phone]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reason = new URLSearchParams(window.location.search).get("reason");
    if (reason === "insufficient") {
      toast.error("Insufficient balance");
    }
  }, []);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Could not copy");
    }
  };

  const submitKyc = async () => {
    const digits = bvn.replace(/\D/g, "");
    if (digits.length !== 11) {
      toast.error("Enter your 11-digit BVN");
      return;
    }
    try {
      await kycMutation.mutateAsync({
        bvn: digits,
        middleName: middleName.trim() || undefined,
        phone: phone.replace(/\D/g, ""),
      });
      toast.success("Virtual account created");
      setBvn("");
    } catch {
      /* axios interceptor toasts */
    }
  };

  const addTestFunds = async () => {
    const amount = Number(testAmount);
    if (!Number.isFinite(amount) || amount < 50) {
      toast.error("Enter at least ₦50");
      return;
    }
    try {
      await simulateMutation.mutateAsync(amount);
      toast.success(`₦${amount.toLocaleString()} added to wallet`);
    } catch {
      /* interceptor toasts */
    }
  };

  // While this page is open, poll the cheap balance-only endpoint every 15s
  // (paused while the tab is hidden). The full wallet (accounts and fees) is
  // not re-fetched, so polling never makes the backend call the payment
  // provider. When the balance changes, the cached wallet is patched and the
  // activity list re-fetched.
  const queryClient = useQueryClient();
  const router = useRouter();
  const hasAccounts = (wallet?.accounts?.length ?? 0) > 0;
  useEffect(() => {
    if (!hasAccounts) return;
    let busy = false;
    const tick = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        let balance: number;
        try {
          // Looks for new deposits at VTUGate, so they show without waiting
          // for the webhook or the background sync.
          ({ balance } = await checkWalletFunding());
        } catch {
          ({ balance } = await fetchWalletBalance());
        }
        const cached = queryClient.getQueryData<WalletDto>(["wallet"]);
        if (cached && Number(cached.balance) !== Number(balance)) {
          queryClient.setQueryData<WalletDto>(["wallet"], {
            ...cached,
            balance,
          });
          void queryClient.invalidateQueries({ queryKey: ["wallet-ledger"] });
        }
      } catch {
        // Try again on the next tick.
      } finally {
        busy = false;
      }
    };
    void tick();
    const timer = window.setInterval(tick, 10000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hasAccounts, queryClient]);

  // The balance can rise from a deposit, a refund or an admin adjustment, so
  // the message only says the balance went up.
  const lastBalance = useRef<number | null>(null);
  useEffect(() => {
    if (wallet?.balance == null) return;
    const now = Number(wallet.balance);
    if (lastBalance.current != null && now > lastBalance.current) {
      toast.success(
        `Wallet balance updated: +${formatNaira(now - lastBalance.current)}`,
      );
    }
    lastBalance.current = now;
  }, [wallet?.balance]);

  // After the user sends money from their bank app, check for the deposit and
  // then take them to the Purchase page with fresh wallet data.
  const finishTransfer = async () => {
    setFinishing(true);
    try {
      // Check for the deposit first so the Purchase page already shows it.
      await Promise.race([
        checkWalletFunding(),
        new Promise((resolve) => window.setTimeout(resolve, 8000)),
      ]);
    } catch {
      // Go to the Purchase page anyway.
    }
    await queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet-ledger"] });
    router.push("/payments");
  };

  const accounts = wallet?.accounts ?? [];
  const showKyc = accounts.length === 0;
  const available = Number(wallet?.balance ?? 0);
  const insufficient = !isLoading && available <= 0;
  const ledgerRows = ledgerQuery.data?.data ?? [];
  const pagination = ledgerQuery.data?.pagination;

  return (
    <DashboardNav title="Fund Wallet">
      <div className="mx-auto w-full max-w-[980px] px-4 py-6 sm:px-6 lg:px-8">
        <div
          className="mb-6 flex items-center justify-between rounded-[20px] px-6 py-5 text-white"
          style={{ background: CN.gradient }}
        >
          <div>
            <p className="text-sm text-white/80">Wallet balance</p>
            <p className="text-[28px] font-bold tabular-nums">
              {isLoading ? "…" : formatNaira(wallet?.balance ?? 0)}
            </p>
          </div>
          <Wallet className="h-10 w-10 opacity-80" />
        </div>

        {insufficient ? (
          <div className="mb-6 rounded-[16px] border border-amber-200 bg-amber-50 px-5 py-4 text-amber-950">
            <p className="text-sm font-semibold">Insufficient balance</p>
            <p className="mt-1 text-sm text-amber-900/80">
              Your wallet has no available funds. Add money to your wallet
              before making a purchase.
            </p>
          </div>
        ) : null}

        {showKyc ? (
          <div className="mb-6 rounded-[20px] border border-[#ECEEF3] bg-white p-6">
            <h2 className="mb-1 text-lg font-semibold text-[#111]">
              Add funds — verify BVN for your account number
            </h2>
            <p className="mb-4 text-sm text-[#6b6b76]">
              On the live site, Add Funds is a bank transfer into your personal
              virtual account (not a test credit button). After you complete BVN,
              transfer from your bank app. CrediNet credits your wallet when the
              payment provider confirms the transfer.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">BVN</label>
                <Input
                  inputMode="numeric"
                  maxLength={11}
                  value={bvn}
                  onChange={(e) => setBvn(e.target.value.replace(/\D/g, ""))}
                  placeholder="11-digit BVN"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Phone (0XXXXXXXXXX)
                </label>
                <Input
                  inputMode="numeric"
                  maxLength={11}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="08012345678"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium">
                  Middle name (optional)
                </label>
                <Input
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  placeholder="As on BVN"
                />
              </div>
            </div>
            <Button
              className="mt-4"
              onClick={() => void submitKyc()}
              disabled={kycMutation.isPending}
            >
              {kycMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Create virtual account"
              )}
            </Button>
          </div>
        ) : null}

        {wallet?.simulateEnabled ? (
          <div className="mb-6 rounded-[20px] border border-dashed border-[#A144F7] bg-white p-6">
            <h2 className="mb-1 text-lg font-semibold text-[#111]">
              Add test funds (local / staging only)
            </h2>
            <p className="mb-4 text-sm text-[#6b6b76]">
              This control is hidden in production. It credits your wallet
              immediately so you can test purchases without a bank transfer.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Amount (₦)</label>
                <Input
                  className="w-40"
                  inputMode="numeric"
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value.replace(/[^\d.]/g, ""))}
                />
              </div>
              <Button
                onClick={() => void addTestFunds()}
                disabled={simulateMutation.isPending}
              >
                {simulateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Add test funds"
                )}
              </Button>
            </div>
          </div>
        ) : null}

        {accounts.length > 0 ? (
          <div className="mb-6 space-y-3">
            <h2 className="text-lg font-semibold text-[#111]">
              Add funds — transfer to any of these accounts
            </h2>
            <p className="text-sm text-[#6b6b76]">
              Use your bank app to send Naira to one of these numbers. The
              platform fee is charged by that account (flat ₦ or %). Your
              wallet is credited with the remainder after the provider confirms
              payment.
            </p>
   
            {accounts.map((acct) => {
              const badge = fundingFeeBadge(acct);
              const { deducted, net } = fundingFeeDeduction(
                sendAmount,
                acct,
              );
              const canEstimate =
                Number.isFinite(sendAmount) && sendAmount > 0 && Boolean(badge);
              return (
              <div
                key={`${acct.provider}-${acct.acctNum}`}
                className="rounded-[20px] border border-[#ECEEF3] bg-white p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs uppercase tracking-wide text-[#8a8a94]">
                    {acct.provider}
                  </p>
                  {badge ? (
                    <span className="rounded-full bg-[#E8F8EF] px-2 py-0.5 text-xs font-semibold text-[#1B7A46]">
                      {badge}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs font-medium text-[#6b6b76]">
                      Fee may apply
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-2xl font-bold tracking-wide text-[#111]">
                    {acct.acctNum}
                  </p>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#A144F7]"
                    onClick={() => void copy(acct.acctNum, "Account number")}
                  >
                    <Copy className="h-4 w-4" />
                    Copy
                  </button>
                </div>
                <p className="mt-1 text-sm text-[#55555d]">{acct.bankName}</p>
                <p className="text-sm text-[#55555d]">{acct.acctName}</p>
               
                <p className="mt-2 text-xs text-[#8a8a94]">
                  Status: {acct.status || "approved"}
                </p>
              </div>
              );
            })}

            <div className="rounded-[20px] border border-[#D9F2E3] bg-[#F3FBF6] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1B7A46]" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#111]">
                    Made the transfer?
                  </p>
                  <p className="mt-1 text-sm text-[#55555d]">
                    After a successful transfer, click <strong>Done</strong>.
                    You&apos;ll go to the Purchase page with your updated balance.
                    Credits usually arrive within a few minutes.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                className="mt-4 w-full rounded-full text-white sm:w-auto sm:px-8"
                style={{ background: CN.gradient }}
                onClick={finishTransfer}
                disabled={finishing}
              >
                {finishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Done"
                )}
              </Button>
            </div>
          </div>
        ) : null}

        <div className="rounded-[20px] border border-[#ECEEF3] bg-white p-5">
          <h2 className="mb-3 text-lg font-semibold text-[#111]">
            Recent wallet activity
          </h2>
          {ledgerQuery.isLoading ? (
            <p className="text-sm text-[#6b6b76]">Loading…</p>
          ) : !ledgerRows.length ? (
            <p className="text-sm text-[#6b6b76]">No credits or purchases yet.</p>
          ) : (
            <>
            <ul className="divide-y divide-[#F0F1F4]">
              {ledgerRows.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#111]">{row.label}</p>
                    <p className="text-xs text-[#8a8a94]">
                      {row.description}
                    </p>
                    <p className="text-xs text-[#8a8a94]">
                      <span
                        className={
                          row.status === "REVERSED"
                            ? "font-semibold text-rose-600"
                            : row.status === "REVERSAL"
                              ? "font-semibold text-[#111]"
                              : undefined
                        }
                      >
                        {row.status}
                      </span>
                      {row.reference ? ` · ${row.reference}` : ""}
                      {" · "}
                      {formatLagosDateTime(row.createdAt)}
                    </p>
                    {row.reversed ? (
                      <p className="text-xs text-rose-600">
                        Reversed: not part of your available balance
                      </p>
                    ) : null}
                  </div>
                  <p
                    className={
                      row.reversed
                        ? "font-semibold text-[#9a9aa4] line-through"
                        : row.direction === "credit"
                          ? "font-semibold text-emerald-600"
                          : "font-semibold text-[#111]"
                    }
                  >
                    {row.direction === "credit" ? "+" : "-"}
                    {formatNaira(row.amount)}
                  </p>
                </li>
              ))}
            </ul>
            {pagination ? (
              <div className="mt-4 flex flex-col gap-3 border-t border-[#F0F1F4] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#6b6b76]">
                  Page {pagination.page} of {pagination.totalPages} ·{" "}
                  {pagination.total} transactions
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!pagination.hasPreviousPage || ledgerQuery.isFetching}
                    onClick={() => setLedgerPage((page) => Math.max(1, page - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!pagination.hasNextPage || ledgerQuery.isFetching}
                    onClick={() => setLedgerPage((page) => page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
            </>
          )}
        </div>
      </div>
    </DashboardNav>
  );
}
