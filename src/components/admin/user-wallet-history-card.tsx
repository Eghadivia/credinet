"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  fetchAdminFundingEvents,
  fetchAdminUserWalletFunding,
  fetchAdminUserWalletLedger,
  releaseAdminFundingEvent,
  verifyAdminWalletFundingOwnership,
  type FundingEventStatus,
} from "@/services/admin-wallet-funding.api";

const PAGE_SIZE = 10;

const LEDGER_STATUS: Record<string, string> = {
  SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REVERSED: "bg-rose-50 text-rose-700 border-rose-200",
  REVERSAL: "bg-zinc-100 text-zinc-800 border-zinc-300",
  REFUNDED: "bg-sky-50 text-sky-700 border-sky-200",
};

const EVENT_STATUS: Record<FundingEventStatus, string> = {
  CREDITED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  QUARANTINED: "bg-amber-50 text-amber-800 border-amber-200",
  FOREIGN: "bg-zinc-100 text-zinc-700 border-zinc-300",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  REVERSED: "bg-rose-50 text-rose-700 border-rose-200",
};

function apiError(err: unknown) {
  const res = (
    err as { response?: { status?: number; data?: { message?: unknown } } }
  )?.response;
  if (res?.status === 403) return "Only a Super Admin can do this.";
  const msg = res?.data?.message;
  return Array.isArray(msg)
    ? msg.join(", ")
    : typeof msg === "string"
      ? msg
      : "Request failed.";
}

const naira = (n: number) =>
  `₦${Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })
    : "—";

/** Admin view of one user's wallet ledger (incl. reversals) and funding events. */
export function UserWalletHistoryCard({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const ledger = useQuery({
    queryKey: ["admin", "users", userId, "wallet-ledger", page],
    queryFn: () => fetchAdminUserWalletLedger(userId, page, PAGE_SIZE),
  });
  const events = useQuery({
    queryKey: ["admin", "users", userId, "funding-events"],
    queryFn: () => fetchAdminFundingEvents({ userId, limit: 50 }),
  });

  const funding = useQuery({
    queryKey: ["admin", "users", userId, "wallet-funding"],
    queryFn: () => fetchAdminUserWalletFunding(userId),
  });
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "users", userId] });

  const approve = useMutation({
    mutationFn: (walletId: string) =>
      verifyAdminWalletFundingOwnership(walletId),
    onSuccess: () => {
      toast.success(
        "Funding account approved. New deposits will credit automatically.",
      );
      void refresh();
    },
    onError: (err) => toast.error(apiError(err)),
  });
  const release = useMutation({
    mutationFn: (eventId: string) => releaseAdminFundingEvent(eventId),
    onSuccess: (res) => {
      toast.success(`Deposit credited. New balance ${naira(res.balance)}.`);
      void refresh();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const onApprove = (walletId: string) => {
    if (
      window.confirm(
        "Approve this VTUGate account for this server?\n\nOnly do this if the account is not used for testing anywhere else. Future deposits will credit automatically. Held deposits still need Release.",
      )
    ) {
      approve.mutate(walletId);
    }
  };
  const onRelease = (eventId: string, amount: number, ref: string) => {
    if (
      window.confirm(
        `Credit ${naira(amount)} to this wallet?\n\nReference: ${ref}\n\nCheck it is in the VTUGate dashboard first. This cannot be done twice.`,
      )
    ) {
      release.mutate(eventId);
    }
  };

  const status = funding.data;
  const rows = ledger.data?.data ?? [];
  const pagination = ledger.data?.pagination;
  const flagged = (events.data?.data ?? []).filter(
    (e) => e.status !== "CREDITED",
  );

  return (
    <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg text-zinc-900">Wallet History</CardTitle>
        <CardDescription className="text-zinc-600">
          Every wallet credit and debit. Reversed deposits stay visible and are
          not part of the balance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {status ? (
          <div
            className={cn(
              "rounded-xl border p-3 text-sm",
              !status.funding.enabled ||
                status.externalRefOrigin === "RECOVERED"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-zinc-200 bg-zinc-50 text-zinc-700",
            )}
          >
            {!status.funding.enabled ? (
              <p>
                <span className="font-semibold">
                  Wallet funding is switched off on this server.
                </span>{" "}
                {status.funding.problems.join(" ")}
              </p>
            ) : !status.walletId ? (
              <p>This user has no wallet yet.</p>
            ) : status.externalRefOrigin === "RECOVERED" ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p>
                  <span className="font-semibold">
                    Deposits are held for review.
                  </span>{" "}
                  This wallet is linked to a VTUGate account that may also have
                  been used elsewhere, so new deposits wait for approval.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 rounded-xl"
                  disabled={approve.isPending}
                  onClick={() => onApprove(status.walletId as string)}
                >
                  {approve.isPending ? "Approving…" : "Approve funding account"}
                </Button>
              </div>
            ) : (
              <p>
                Deposits credit automatically (
                {status.externalRefOrigin === "VERIFIED"
                  ? "approved by admin"
                  : "account created by this server"}
                ).
              </p>
            )}
          </div>
        ) : null}

        {ledger.isError ? (
          <p className="text-sm text-rose-600">
            Could not load wallet history.
          </p>
        ) : ledger.isLoading ? (
          <p className="text-sm text-zinc-500">Loading wallet history…</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-200">
            <Table>
              <TableHeader>
                <TableRow className="bg-zinc-50/80">
                  <TableHead>Type</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Balance after</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length ? (
                  rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="font-medium text-zinc-900">{row.label}</p>
                        {row.type === "DEBIT_FUND_REVERSAL" || row.reversed ? (
                          <p className="max-w-[280px] text-xs text-zinc-500">
                            {row.type === "DEBIT_FUND_REVERSAL"
                              ? row.description
                              : row.reversalReason}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate font-mono text-xs text-zinc-600">
                        {row.reference ?? "—"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-semibold tabular-nums",
                          row.reversed
                            ? "text-zinc-400 line-through"
                            : row.direction === "credit"
                              ? "text-emerald-600"
                              : "text-zinc-900",
                        )}
                      >
                        {row.direction === "credit" ? "+" : "-"}
                        {naira(row.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-full border",
                            LEDGER_STATUS[row.status],
                          )}
                        >
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-zinc-600">
                        {row.balanceAfter != null
                          ? naira(row.balanceAfter)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-zinc-600">
                        {when(row.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-sm text-zinc-500"
                    >
                      No wallet activity yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {pagination && pagination.total > 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-600">
              Page {pagination.page} of {pagination.totalPages} ·{" "}
              {pagination.total} entries
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl border-zinc-200"
                disabled={!pagination.hasPreviousPage || ledger.isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl border-zinc-200"
                disabled={!pagination.hasNextPage || ledger.isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Funding events needing attention
          </p>
          {events.isError ? (
            <p className="text-sm text-rose-600">
              Could not load funding events.
            </p>
          ) : flagged.length ? (
            <ul className="space-y-2">
              {flagged.map((e) => (
                <li
                  key={e.id}
                  className="rounded-xl border border-zinc-200 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-full border",
                        EVENT_STATUS[e.status],
                      )}
                    >
                      {e.status}
                    </Badge>
                    <span className="font-mono text-xs text-zinc-600">
                      {e.providerRef}
                    </span>
                    <span className="font-semibold tabular-nums text-zinc-900">
                      {naira(e.amount)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {e.reason ?? "—"} · deposit {when(e.providerDate)} ·{" "}
                    {e.source.toLowerCase()}
                  </p>
                  {e.status === "QUARANTINED" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-2 rounded-xl border-zinc-300"
                      disabled={release.isPending}
                      onClick={() => onRelease(e.id, e.amount, e.providerRef)}
                    >
                      {release.isPending && release.variables === e.id
                        ? "Releasing…"
                        : "Release to wallet"}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">None.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
