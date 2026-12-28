"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  Download,
  XCircle,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import axios from "axios";
import { toast } from "sonner";
import {
  downloadTransactionReceipt,
  fetchTransactionsByReference,
  type TransactionDto,
} from "@/services/transactions.api";
import DashboardNav from "../dashboard-nav/dashboard-nav";
import { formatLagosDateTime } from "@/lib/time/lagos";
import { clearPendingPaymentReturn } from "@/lib/payments/payment-return";
import {
  extractElectricityDetails,
  isElectricityTokenPending,
  readCachedElectricityPurchaseReceipt,
} from "@/lib/payments/electricity-token";
import { CopyTokenButton } from "@/components/payments/copy-token-button";

const FINAL_STATUSES = new Set([
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "REFUND_PENDING",
  "EXPIRED",
  "CANCELLED",
]);

type BulkFilter = "all" | "success" | "failed";

function refundLabel(status: string) {
  const s = status.toUpperCase();
  if (s === "REFUNDED") return "Payment is refunded";
  if (s === "REFUND_PENDING") return "Refund processing";
  return "";
}

function isInsufficientFundsReason(reason: unknown) {
  return /insufficient\s+(wallet\s+)?(fund|balance)|insufficient\s+fund/i.test(
    String(reason || ""),
  );
}

function statusBadgeClass(status: string) {
  const s = status.toUpperCase();
  if (s === "SUCCESS") return "bg-green-100 text-green-700";
  if (s === "REFUNDED") return "bg-purple-100 text-purple-700";
  if (s === "REFUND_PENDING") return "bg-amber-100 text-amber-700";
  if (s === "FAILED" || s === "CANCELLED" || s === "EXPIRED")
    return "bg-red-100 text-red-700";
  return "bg-gray-100 text-gray-600";
}

function isFailedLike(status: string) {
  return [
    "FAILED",
    "REFUNDED",
    "REFUND_PENDING",
    "CANCELLED",
    "EXPIRED",
  ].includes(status.toUpperCase());
}

/** Refund column: only after customer charge failed for a non-insufficient reason. */
function rowRefundDisplay(row: TransactionDto) {
  const status = String(row.status || "").toUpperCase();
  if (status === "SUCCESS") return "";
  if (isInsufficientFundsReason(row.failureReason)) return "";
  if (status !== "REFUNDED" && status !== "REFUND_PENDING") return "";
  return refundLabel(status);
}

function rowReasonDisplay(row: TransactionDto) {
  const status = String(row.status || "").toUpperCase();
  if (status === "SUCCESS") return "";
  return String(row.failureReason || "").trim();
}

function formatPhone(phone: unknown) {
  const raw = String(phone || "").replace(/\D/g, "");
  if (raw.startsWith("234") && raw.length >= 12) return `+234 ${raw.slice(3)}`;
  if (raw.length === 11 && raw.startsWith("0")) return `+234 ${raw.slice(1)}`;
  if (raw.length === 10) return `+234 ${raw}`;
  return phone ? `+234 ${phone}` : "—";
}

export default function PaymentSuccess() {
  const params = useSearchParams();
  const router = useRouter();

  const [providerName, setProviderName] = useState<string | null>(null);

  const reference =
    params.get("tx_ref") ||
    params.get("reference") ||
    params.get("trxref") ||
    params.get("transaction_id");

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [tx, setTx] = useState<any>(null);
  const [dbTx, setDbTx] = useState<any>(null);
  const [batch, setBatch] = useState<TransactionDto[]>([]);
  const [bulkFilter, setBulkFilter] = useState<BulkFilter>("all");

  useEffect(() => {
    if (reference) clearPendingPaymentReturn();
  }, [reference]);

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      return;
    }

    let isSubscribed = true;
    let pollCount = 0;
    const maxPolls = 24;
    // Some DISCOs deliver the token minutes later; backend re-checks every 5 min.
    const TOKEN_POLL_MS = 15_000;
    const maxTokenPolls = 80; // ~20 minutes
    let latestTx: TransactionDto | null = null;

    const queryStatus = (params.get("status") || "").toLowerCase();

    const batchSettled = (rows: TransactionDto[]) => {
      if (!rows.length) return false;
      return rows.every((row) =>
        FINAL_STATUSES.has(String(row.status || "").toUpperCase()),
      );
    };

    const showTransaction = (fetched: {
      transaction: TransactionDto | null;
      batch: TransactionDto[];
    }) => {
      if (!isSubscribed || !fetched.transaction) return true;
      latestTx = fetched.transaction;
      setDbTx(fetched.transaction);
      if (fetched.batch.length) setBatch(fetched.batch);
      setLoading(false);
      const rows = fetched.batch.length > 1 ? fetched.batch : [fetched.transaction];
      const watching = rows.some((row) => Boolean(row.awaitingProviderFinal));
      const settled =
        rows.length > 1
          ? batchSettled(rows) && !watching
          : FINAL_STATUSES.has(String(fetched.transaction.status || "").toUpperCase()) &&
            !watching;
      return !settled;
    };

    const verify = async () => {
      const verifyUrl = `${process.env.NEXT_PUBLIC_API_URL}payments/verify/${reference}${
        queryStatus ? `?status=${encodeURIComponent(queryStatus)}` : ""
      }`;
      void axios
        .get(verifyUrl)
        .then((verifyRes) => {
          if (isSubscribed && verifyRes?.data) setTx(verifyRes.data);
        })
        .catch(() => null);

      try {
        let keepWatching = showTransaction(
          await fetchTransactionsByReference(reference).catch(() => ({
            transaction: null,
            batch: [] as TransactionDto[],
            batchReference: null,
          })),
        );

        while (isSubscribed && keepWatching && pollCount < maxPolls) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
          if (!isSubscribed) return;
          pollCount++;
          keepWatching = showTransaction(
            await fetchTransactionsByReference(reference).catch(() => ({
              transaction: null,
              batch: [] as TransactionDto[],
              batchReference: null,
            })),
          );
        }

        // Electricity succeeded but the token is still on its way: keep
        // polling slowly so it appears here without a manual refresh.
        let tokenPolls = 0;
        while (
          isSubscribed &&
          tokenPolls < maxTokenPolls &&
          isElectricityTokenPending(
            latestTx as Record<string, unknown> | null,
          )
        ) {
          await new Promise((resolve) => setTimeout(resolve, TOKEN_POLL_MS));
          if (!isSubscribed) return;
          tokenPolls++;
          showTransaction(
            await fetchTransactionsByReference(reference).catch(() => ({
              transaction: null,
              batch: [] as TransactionDto[],
              batchReference: null,
            })),
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    };

    void verify();
    return () => {
      isSubscribed = false;
    };
  }, [reference, params]);

  useEffect(() => {
    const stored = localStorage.getItem("provider");

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setProviderName(parsed.providerName || null);
        localStorage.removeItem("provider");
      } catch (e) {
        console.error("Failed to parse payment meta", e);
      }
    }
  }, []);

  const handleDownload = async () => {
    try {
      setDownloading(true);

      let transactionId = dbTx?.id as string | undefined;
      let batchRows = batch;

      if (!transactionId && reference) {
        const fetched = await fetchTransactionsByReference(reference);
        transactionId = fetched.transaction?.id;
        if (fetched.transaction) setDbTx(fetched.transaction);
        if (fetched.batch.length) {
          setBatch(fetched.batch);
          batchRows = fetched.batch;
        }
      }

      if (!transactionId) {
        toast.error("Transaction receipt is not ready yet. Please try again.");
        return;
      }

      const { blob, filename, message } = await downloadTransactionReceipt(
        String(transactionId),
        { batch: batchRows.length > 1 },
      );

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(message);
    } catch (error) {
      console.error("Failed to download receipt", error);
      toast.error("Failed to download receipt");
    } finally {
      setDownloading(false);
    }
  };

  const cachedElectricityReceipt = useMemo(
    () => readCachedElectricityPurchaseReceipt(reference),
    [reference],
  );

  const electricityDetails = useMemo(
    () => extractElectricityDetails(dbTx, tx, cachedElectricityReceipt),
    [dbTx, tx, cachedElectricityReceipt],
  );

  const isBulk = batch.length > 1;

  const successCount = useMemo(
    () =>
      batch.filter((r) => String(r.status).toUpperCase() === "SUCCESS").length,
    [batch],
  );
  const refundedCount = useMemo(
    () =>
      batch.filter((r) => {
        const s = String(r.status).toUpperCase();
        if (s !== "REFUNDED" && s !== "REFUND_PENDING") return false;
        // Insufficient-fund cases are not shown as refund rows
        return !isInsufficientFundsReason(r.failureReason);
      }).length,
    [batch],
  );
  const failedCount = useMemo(
    () => batch.filter((r) => isFailedLike(String(r.status || ""))).length,
    [batch],
  );

  const filteredBatch = useMemo(() => {
    if (bulkFilter === "success") {
      return batch.filter((r) => String(r.status).toUpperCase() === "SUCCESS");
    }
    if (bulkFilter === "failed") {
      return batch.filter((r) => isFailedLike(String(r.status || "")));
    }
    return batch;
  }, [batch, bulkFilter]);

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#F8FAFC]">
        <div className="relative flex items-center justify-center">
          <div className="h-12 w-12 rounded-full border-4 border-red-100 border-t-[#EE1C25] animate-spin" />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-base font-semibold text-gray-800">
            Verifying payment...
          </p>
          <p className="text-xs text-gray-400">
            Please wait while we confirm your transaction status.
          </p>
        </div>
      </div>
    );
  }

  const status = (dbTx?.status || "").toUpperCase();
  const queryStatusRaw = (params.get("status") || "").toLowerCase();

  let rawFailureReason = dbTx?.failureReason || "";
  if (rawFailureReason === "Amount < ₦50") {
    rawFailureReason = "";
  }

  const isCancelled =
    (!isBulk &&
      (status === "CANCELLED" ||
        queryStatusRaw === "cancelled" ||
        queryStatusRaw === "canceled")) ||
    (isBulk &&
      batch.every((r) => String(r.status).toUpperCase() === "CANCELLED"));
  const isExpired = !isBulk && status === "EXPIRED";
  const isRefunded =
    (!isBulk && status === "REFUNDED") ||
    (isBulk &&
      successCount === 0 &&
      failedCount > 0 &&
      batch.every((r) => String(r.status).toUpperCase() === "REFUNDED"));
  const isRefundPending = !isBulk && status === "REFUND_PENDING";
  const isPartialBulk = isBulk && successCount > 0 && failedCount > 0;
  const isAllBulkFailed =
    isBulk && successCount === 0 && failedCount === batch.length;
  const isProcessing =
    !isBulk &&
    (status === "PROCESSING" ||
      status === "PENDING" ||
      status === "INITIATED" ||
      status === "PAID" ||
      status === "RETRY");
  const isFailed =
    (!isBulk && (status === "FAILED" || isExpired || isCancelled)) ||
    isAllBulkFailed;
  const isUnsuccessful =
    !isBulk && (isFailed || isRefunded || isRefundPending);

  const charged = isBulk
    ? batch.reduce((sum, r) => sum + Number(r.amount || 0), 0)
    : Number(tx?.data?.amount_naira ?? tx?.amount_naira ?? dbTx?.amount ?? 0);

  const providerFailureReason = isUnsuccessful
    ? rawFailureReason ||
      (isCancelled
        ? "Payment link was cancelled before checkout completion"
        : isExpired
          ? "Payment session timed out or was abandoned before checkout completion"
          : isRefunded || isRefundPending
            ? "Selected plan/service could not be fulfilled by provider"
            : "Transaction processing failed")
    : null;

  let refundStatusMessage = "";
  if (isRefunded) {
    refundStatusMessage = "Payment is refunded";
  } else if (isRefundPending) {
    refundStatusMessage = "Refund processing";
  }

  const meterNumber =
    dbTx?.meterNumber || electricityDetails.meterNumber || null;

  const recipient =
    dbTx?.phone ||
    meterNumber ||
    dbTx?.smartcard ||
    reference ||
    "N/A";

  const title = isCancelled
    ? "Transaction Cancelled"
    : isPartialBulk
      ? "Bulk Airtime Results"
      : isAllBulkFailed || isUnsuccessful
        ? "Transaction Failed"
        : isProcessing
          ? "Transaction Processing"
          : isBulk
            ? "Bulk Airtime Results"
            : "Payment Success";

  const heading = isBulk
    ? isPartialBulk
      ? "Bulk airtime payment"
      : isAllBulkFailed
        ? "Bulk airtime failed"
        : isCancelled
          ? "Bulk airtime cancelled"
          : "Bulk airtime successful"
    : isRefunded
      ? "Transaction Failed & Refunded"
      : isRefundPending
        ? "Transaction Failed (Refund Pending)"
        : isCancelled
          ? "Transaction Cancelled"
          : isFailed
            ? "Transaction Failed"
            : isProcessing
              ? "Transaction Processing"
              : "Transaction Successful";

  const createdAtLabel = dbTx?.createdAt
    ? formatLagosDateTime(dbTx.createdAt)
    : tx?.data?.paid_at
      ? formatLagosDateTime(tx.data.paid_at)
      : "N/A";

  /* ---------- Bulk-only layout ---------- */
  if (isBulk) {
    const showReasonColumn = bulkFilter !== "success" && failedCount > 0;
    const showRefundColumn =
      bulkFilter !== "success" &&
      filteredBatch.some((row) => Boolean(rowRefundDisplay(row)));
    const showRefundSummary = refundedCount > 0;
    const summaryCols = showRefundSummary ? "sm:grid-cols-4" : "sm:grid-cols-3";
    const tableColCount =
      3 + (showReasonColumn ? 1 : 0) + (showRefundColumn ? 1 : 0);

    const filterBtn = (key: BulkFilter, label: string) => {
      const active = bulkFilter === key;
      return (
        <button
          key={key}
          type="button"
          onClick={() => setBulkFilter(key)}
          className={[
            "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition",
            active
              ? "bg-[#111111] text-white"
              : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]",
          ].join(" ")}
        >
          {label}
        </button>
      );
    };

    return (
      <DashboardNav title={title}>
        <div className="mx-auto mt-4 max-w-5xl px-4">
          <button
            onClick={() => router.replace("/dashboard")}
            className="flex items-center gap-2 text-sm text-gray-600 transition hover:text-black"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        <div className="mx-auto max-w-5xl px-4 pb-12 pt-4">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {isPartialBulk ? (
                <div className="rounded-full bg-amber-100 p-3">
                  <AlertTriangle className="h-6 w-6 text-amber-600" />
                </div>
              ) : isAllBulkFailed ? (
                <div className="rounded-full bg-red-100 p-3">
                  <XCircle className="h-6 w-6 text-red-600" />
                </div>
              ) : (
                <div className="rounded-full bg-green-100 p-3">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{heading}</h1>
                <p className="mt-1 text-sm text-gray-500">
                  {dbTx?.provider || providerName || "Network"} ·{" "}
                  {batch.length} recipients · {createdAtLabel}
                </p>
              </div>
            </div>

            <button
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-red-600 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloading ? "Downloading..." : "Download Receipt"}
            </button>
          </div>

          <div className={`mb-5 grid gap-3 ${summaryCols}`}>
            <div className="rounded-2xl border border-[#ECEEF3] bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Total charged
              </p>
              <p className="mt-1 text-xl font-bold text-gray-900">
                ₦{charged.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-green-600">
                Successful
              </p>
              <p className="mt-1 text-xl font-bold text-green-700">
                {successCount}
              </p>
            </div>
            <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                Failed
              </p>
              <p className="mt-1 text-xl font-bold text-red-700">{failedCount}</p>
            </div>
            {showRefundSummary ? (
              <div className="rounded-2xl border border-purple-100 bg-purple-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-600">
                  Refunded / pending
                </p>
                <p className="mt-1 text-xl font-bold text-purple-700">
                  {refundedCount}
                </p>
              </div>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-[20px] border border-[#ECEEF3] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F0F4] px-4 py-3 sm:px-5">
              <p className="text-sm font-semibold text-gray-800">
                Recipient results
              </p>
              <div className="flex flex-wrap gap-2">
                {filterBtn("all", `All (${batch.length})`)}
                {filterBtn("success", `Success (${successCount})`)}
                {filterBtn("failed", `Failed (${failedCount})`)}
              </div>
            </div>

            <div className="max-h-[480px] overflow-auto">
              <table
                className={[
                  "w-full text-left text-sm",
                  showRefundColumn
                    ? "min-w-[640px]"
                    : showReasonColumn
                      ? "min-w-[520px]"
                      : "min-w-[420px]",
                ].join(" ")}
              >
                <thead className="sticky top-0 bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold sm:px-5">Phone</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    {showReasonColumn ? (
                      <th className="px-4 py-3 font-semibold">Reason</th>
                    ) : null}
                    {showRefundColumn ? (
                      <th className="px-4 py-3 font-semibold sm:px-5">
                        Refund
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {filteredBatch.length === 0 ? (
                    <tr>
                      <td
                        colSpan={tableColCount}
                        className="px-5 py-10 text-center text-sm text-gray-400"
                      >
                        No recipients in this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredBatch.map((row) => {
                      const rowStatus = String(row.status || "").toUpperCase();
                      const reason = rowReasonDisplay(row);
                      const refund = rowRefundDisplay(row);
                      const displayStatus =
                        isInsufficientFundsReason(row.failureReason) &&
                        (rowStatus === "REFUNDED" ||
                          rowStatus === "REFUND_PENDING")
                          ? "FAILED"
                          : rowStatus;
                      return (
                        <tr
                          key={String(row.id)}
                          className="border-t border-[#F3F4F6] hover:bg-[#FAFAFA]"
                        >
                          <td className="px-4 py-3 font-medium text-gray-900 sm:px-5">
                            {formatPhone(row.phone)}
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            ₦{Number(row.amount || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadgeClass(displayStatus)}`}
                            >
                              {displayStatus.replace(/_/g, " ")}
                            </span>
                          </td>
                          {showReasonColumn ? (
                            <td className="max-w-[220px] px-4 py-3 text-xs text-gray-600">
                              {reason ? (
                                <span className="line-clamp-2">{reason}</span>
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>
                          ) : null}
                          {showRefundColumn ? (
                            <td className="px-4 py-3 text-xs font-medium text-purple-700 sm:px-5">
                              {refund || (
                                <span className="font-normal text-gray-300">
                                  —
                                </span>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DashboardNav>
    );
  }

  /* ---------- Single-transaction layout (unchanged) ---------- */
  return (
    <DashboardNav title={title}>
      <div className="mx-auto mt-4 max-w-7xl px-4">
        <button
          onClick={() => router.replace("/dashboard")}
          className="flex items-center gap-2 text-sm text-gray-600 transition hover:text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      <div className="mt-0 flex flex-col items-center justify-center px-4 pb-12">
        {isRefunded ? (
          <div className="mb-4 rounded-full bg-purple-100 p-4">
            <RotateCcw className="h-8 w-8 text-purple-600" />
          </div>
        ) : isFailed || isRefundPending ? (
          <div className="mb-4 rounded-full bg-red-100 p-4">
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
        ) : (
          <div className="mb-4 rounded-full bg-green-100 p-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
        )}

        <h1 className="mb-2 text-2xl font-bold text-gray-800">{heading}</h1>

        <p className="mb-6 max-w-md text-center text-gray-500">
          {isRefunded
            ? "The utility provider could not fulfill this request. Your payment was automatically refunded back to your payment account."
            : isRefundPending
              ? "The utility provider could not fulfill this request. Refund is being processed."
              : isCancelled
                ? "You returned from the payment gateway without completing your payment."
                : isFailed
                  ? "Your transaction could not be processed by the provider."
                  : "Please confirm the account information below is correct."}
        </p>

        {isUnsuccessful && (
          <div className="mb-6 w-full max-w-md rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
              <div className="space-y-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-red-600">
                    Reason for Failure
                  </p>
                  <p className="mt-0.5 text-sm font-medium leading-relaxed text-red-900">
                    {providerFailureReason}
                  </p>
                </div>

                {refundStatusMessage && (
                  <div className="border-t border-red-200/60 pt-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-600">
                      Refund Status
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-relaxed text-red-900">
                      {refundStatusMessage}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="w-full max-w-md rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_18px_50px_rgba(23,23,23,0.06)]">
          <p className="mb-1 text-xs text-gray-400">PLAN DETAILS</p>

          <h2 className="mb-4 text-lg font-semibold">
            {dbTx?.type || tx?.type || "Service Payment"}
          </h2>

          <div className="mb-4 flex justify-between gap-4 text-sm">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-400">PROVIDER</p>
              <p className="font-medium">
                {dbTx?.provider || providerName || "N/A"}
              </p>
            </div>

            <div className="min-w-0 flex-1 text-right">
              <p className="text-xs text-gray-400">
                {meterNumber ? "METER NUMBER" : "PHONE NUMBER"}
              </p>
              <p className="font-medium break-all">
                {meterNumber || recipient}
              </p>
            </div>
          </div>

          {meterNumber &&
            (electricityDetails.customerAddress ||
              electricityDetails.customerName) && (
              <div className="mb-4 border-t pt-4 text-sm">
                {electricityDetails.customerName ? (
                  <div className="mb-3">
                    <p className="text-xs text-gray-400">CUSTOMER NAME</p>
                    <p className="font-medium">
                      {electricityDetails.customerName}
                    </p>
                  </div>
                ) : null}
                {electricityDetails.customerAddress ? (
                  <div>
                    <p className="text-xs text-gray-400">METER ADDRESS</p>
                    <p className="font-medium leading-snug">
                      {electricityDetails.customerAddress}
                    </p>
                  </div>
                ) : null}
              </div>
            )}

          {(() => {
            const paymentUsedFor = String(
              dbTx?.paymentUsedFor ||
                (cachedElectricityReceipt as any)?.data?.payment_used_for ||
                "",
            ).toLowerCase();
            const isDebtPayment =
              paymentUsedFor === "debt" ||
              Boolean(dbTx?.isDebtPayment);
            const debtBefore =
              dbTx?.debtBefore != null ? Number(dbTx.debtBefore) : null;
            const debtRemaining =
              dbTx?.debtRemaining != null
                ? Number(dbTx.debtRemaining)
                : null;

            if (isDebtPayment) {
              return (
                <div className="mb-4 space-y-3 border-t pt-4 text-sm">
                  <div className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                      Debt payment
                    </p>
                    <p className="mt-1 text-[13px] leading-snug">
                      Payment successful — applied to outstanding debt on this
                      meter. No prepaid token or units were issued.
                    </p>
                  </div>
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="text-xs text-gray-400">DEBT BEFORE</p>
                      <p className="font-medium">
                        {debtBefore != null && Number.isFinite(debtBefore)
                          ? `₦${debtBefore.toLocaleString("en-NG", {
                              maximumFractionDigits: 2,
                            })}`
                          : "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400">REMAINING DEBT</p>
                      <p className="font-medium">
                        {debtRemaining != null &&
                        Number.isFinite(debtRemaining)
                          ? `₦${debtRemaining.toLocaleString("en-NG", {
                              maximumFractionDigits: 2,
                            })}`
                          : "—"}
                      </p>
                    </div>
                  </div>
                  {dbTx?.phone ? (
                    <div className="text-right">
                      <p className="text-xs text-gray-400">PHONE NUMBER</p>
                      <p className="font-medium">{String(dbTx.phone)}</p>
                    </div>
                  ) : null}
                </div>
              );
            }

            const tokenPending =
              !isUnsuccessful &&
              !isBulk &&
              isElectricityTokenPending(dbTx, tx, cachedElectricityReceipt);

            if (
              !isUnsuccessful &&
              (electricityDetails.token ||
                electricityDetails.units ||
                tokenPending)
            ) {
              return (
                <div className="mb-4 space-y-3 border-t pt-4 text-sm">
                  {tokenPending ? (
                    <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                        Electricity Token
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-[13px] leading-snug text-[#111111]">
                        <span className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-[#6D28D9] border-t-transparent" />
                        Your token is being generated by the electricity
                        provider. It will appear here automatically, or check
                        Transaction History shortly.
                      </p>
                    </div>
                  ) : null}
                  {electricityDetails.token ? (
                    <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                            Electricity Token
                          </p>
                          <p className="mt-1 break-all font-mono text-base font-extrabold tracking-wide text-[#111111]">
                            {electricityDetails.token}
                          </p>
                        </div>
                        <CopyTokenButton token={electricityDetails.token} />
                      </div>
                    </div>
                  ) : null}

                  {(electricityDetails.units || (dbTx?.phone && meterNumber)) && (
                    <div className="flex justify-between gap-4">
                      {electricityDetails.units ? (
                        <div>
                          <p className="text-xs text-gray-400">UNITS</p>
                          <p className="font-medium">
                            {electricityDetails.units}
                          </p>
                        </div>
                      ) : (
                        <div />
                      )}
                      {dbTx?.phone && meterNumber ? (
                        <div className="text-right">
                          <p className="text-xs text-gray-400">PHONE NUMBER</p>
                          <p className="font-medium">{String(dbTx.phone)}</p>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            }

            return null;
          })()}

          <div className="flex justify-between border-t pt-4 text-sm">
            <div className="text-gray-500">{createdAtLabel}</div>

            <div className="text-right">
              <p className="text-xs text-gray-400">TOTAL CHARGED</p>
              <p className="font-bold text-gray-800">
                ₦{charged.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleDownload}
          disabled={downloading}
          className="mt-6 flex items-center gap-2 rounded-lg bg-red-500 px-6 py-3 text-white shadow hover:bg-red-600 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {downloading ? "Downloading..." : "Download Receipt"}
        </button>
      </div>
    </DashboardNav>
  );
}
