"use client";

import { TableSkeletonRow } from "@/components/global/skelton-loading/skelton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TransactionDetailsModalHeader } from "@/features/dashboard/transaction-details-modal-header";
import { formatLagosModalDate, formatLagosTableDate } from "@/lib/time/lagos";
import { fetchTransactionById } from "@/services/transactions.api";
import { extractElectricityDetails } from "@/lib/payments/electricity-token";
import { CopyTokenButton } from "@/components/payments/copy-token-button";

interface Transaction {
  id: string;
  serviceType: string;
  provider: string;
  amount: number;
  dateTime: string;
  status: string;
  failureReason?: string;
  meterNumber?: string;
  electricityToken?: string;
  units?: string;
  icon: React.ReactNode;
}

interface Props {
  transactions?: Transaction[];
  loading?: boolean;
  pageSize?: number;
  showPagination?: boolean;
}

function normalizeStatus(s?: string) {
  const v = (s ?? "").toLowerCase().trim();

  if (v.includes("success")) return "SUCCESSFUL";
  if (v.includes("cancel")) return "CANCELLED";
  if (v.includes("expire")) return "EXPIRED";
  if (v.includes("fail") || v.includes("error")) return "FAILED";
  if (v.includes("refund")) return "REFUNDED";
  if (v.includes("pend") || v.includes("initiate")) return "PENDING";

  return "PENDING";
}

/** Table date in West Africa Time */
function formatTableDate(date?: string) {
  if (!date) return "—";
  const formatted = formatLagosTableDate(date);
  return formatted === "—" ? date : formatted;
}

/** Modal date in West Africa Time */
function formatModalDate(date?: string) {
  if (!date) return "—";
  const formatted = formatLagosModalDate(date);
  return formatted === "—" ? date : formatted;
}

function statusBadgeClass(status: string) {
  switch (status) {
    case "SUCCESSFUL":
      return "bg-[#E8F5E9] text-[#28A745]";
    case "PENDING":
      return "bg-[#FFF8E1] text-[#F59E0B]";
    case "FAILED":
      return "bg-[#FEE2E2] text-[#F87171]";
    case "CANCELLED":
      return "bg-[#F3F4F6] text-[#6B7280]";
    case "REFUNDED":
      return "bg-[#E3F2FD] text-[#1976D2]";
    case "EXPIRED":
      return "bg-[#F3F4F6] text-[#6B7280]";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

const ACTION_COLOR = "#FF5A5F";
const AMOUNT_COLOR = "#E57373";

export default function TransactionTable({
  transactions = [],
  loading = false,
  pageSize = 5,
  showPagination = false,
}: Props) {
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<ReturnType<
    typeof extractElectricityDetails
  > | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!selectedTx) {
      setSelectedDetails(null);
      return;
    }

    const initial = {
      token: selectedTx.electricityToken ?? null,
      units: selectedTx.units ?? null,
      meterNumber: selectedTx.meterNumber ?? null,
      customerName: null,
      customerAddress: null,
    };
    setSelectedDetails(initial);

    const isElectricity = selectedTx.serviceType
      .toLowerCase()
      .includes("electric");
    if (!isElectricity || initial.token) return;

    let cancelled = false;
    void fetchTransactionById(selectedTx.id)
      .then((dto) => {
        if (!cancelled && dto) {
          setSelectedDetails(extractElectricityDetails(dto));
        }
      })
      .catch(() => null);

    return () => {
      cancelled = true;
    };
  }, [selectedTx]);

  const totalPages = Math.max(1, Math.ceil(transactions.length / pageSize));

  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return transactions.slice(start, start + pageSize);
  }, [transactions, page, pageSize]);

  const goPrev = () => setPage((p) => Math.max(1, p - 1));
  const goNext = () => setPage((p) => Math.min(totalPages, p + 1));

  return (
    <>
      <div className="overflow-hidden rounded-[16px] border border-[#E8E8EE] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-[#EEEEF2]">
                {(
                  [
                    "Service",
                    "Provider",
                    "Amount",
                    "Date",
                    "Status",
                    "Action",
                  ] as const
                ).map((col) => (
                  <th
                    key={col}
                    className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[#888888]"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableSkeletonRow key={i} />
                ))
              ) : pageRows.length > 0 ? (
                pageRows.map((tx) => {
                  const status = normalizeStatus(tx.status);

                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-[#F0F0F4] last:border-b-0"
                    >
                      <td className="px-5 py-4 text-[14px] font-bold uppercase text-black">
                        {tx.serviceType}
                      </td>

                      <td className="px-5 py-4 text-[14px] text-black">
                        {tx.provider}
                      </td>

                      <td className="px-5 py-4 text-[14px] font-bold text-black">
                        ₦{Number(tx.amount).toLocaleString("en-NG")}
                      </td>

                      <td className="px-5 py-4 text-[13px] text-[#888888]">
                        {formatTableDate(tx.dateTime)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase ${statusBadgeClass(
                            status,
                          )}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="cursor-pointer text-[13px] font-semibold underline underline-offset-2 hover:opacity-80"
                          style={{ color: ACTION_COLOR }}
                        >
                          View Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-[14px] text-[#888888]"
                  >
                    No transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showPagination && transactions.length > 0 && (
        <div className="mt-4 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-full bg-[#212529] px-3 py-1.5 text-[12px] font-medium text-white">
            <button
              type="button"
              onClick={goPrev}
              disabled={page <= 1}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-white/10 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-10 text-center tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={page >= totalPages}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-white/10 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Transaction Details modal — matches design screenshots */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111]/50 p-4"
          onClick={() => setSelectedTx(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-details-title"
        >
          <div
            className="relative w-full max-w-[500px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <TransactionDetailsModalHeader
              onClose={() => setSelectedTx(null)}
            />

            <div className="px-5 pb-6 pt-4">
              <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB]">
                <DetailRow
                  label="Services"
                  value={
                    <span className="font-bold uppercase text-black">
                      {selectedTx.serviceType}
                    </span>
                  }
                />
                <DetailRow
                  label="Provider"
                  value={
                    <span className="lowercase text-black">
                      {selectedTx.provider}
                    </span>
                  }
                />
                <DetailRow
                  label="Amount"
                  value={
                    <span
                      className="font-bold"
                      style={{ color: AMOUNT_COLOR }}
                    >
                      ₦{Number(selectedTx.amount).toLocaleString("en-NG")}
                    </span>
                  }
                />
                <DetailRow
                  label="Date"
                  value={
                    <span className="text-black">
                      {formatModalDate(selectedTx.dateTime)}
                    </span>
                  }
                />
                <DetailRow
                  label="Status"
                  value={
                    <span
                      className={`inline-flex rounded-full px-3.5 py-1 text-[11px] font-bold uppercase ${statusBadgeClass(
                        normalizeStatus(selectedTx.status),
                      )}`}
                    >
                      {normalizeStatus(selectedTx.status)}
                    </span>
                  }
                  last={
                    !(
                      selectedDetails?.meterNumber ||
                      selectedDetails?.token ||
                      selectedDetails?.units ||
                      selectedTx.failureReason ||
                      selectedTx.status === "FAILED" ||
                      selectedTx.status === "REFUNDED" ||
                      selectedTx.status === "CANCELLED"
                    )
                  }
                />
                {selectedDetails?.meterNumber && (
                  <DetailRow
                    label="Meter Number"
                    value={
                      <span className="break-all text-black">
                        {selectedDetails.meterNumber}
                      </span>
                    }
                    last={
                      !(
                        selectedDetails.token ||
                        selectedDetails.units ||
                        selectedTx.failureReason ||
                        selectedTx.status === "FAILED" ||
                        selectedTx.status === "REFUNDED" ||
                        selectedTx.status === "CANCELLED"
                      )
                    }
                  />
                )}
                {selectedDetails?.token && (
                  <DetailRow
                    label="Electricity Token"
                    value={
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <span className="break-all font-mono font-bold text-[#6D28D9]">
                          {selectedDetails.token}
                        </span>
                        <CopyTokenButton token={selectedDetails.token} />
                      </div>
                    }
                    last={
                      !(
                        selectedDetails.units ||
                        selectedTx.failureReason ||
                        selectedTx.status === "FAILED" ||
                        selectedTx.status === "REFUNDED" ||
                        selectedTx.status === "CANCELLED"
                      )
                    }
                  />
                )}
                {selectedDetails?.units && (
                  <DetailRow
                    label="Units"
                    value={
                      <span className="break-all text-black">
                        {selectedDetails.units}
                      </span>
                    }
                    last={
                      !(
                        selectedTx.failureReason ||
                        selectedTx.status === "FAILED" ||
                        selectedTx.status === "REFUNDED" ||
                        selectedTx.status === "CANCELLED"
                      )
                    }
                  />
                )}
                {(() => {
                  const txStatus = String(selectedTx.status || "").toUpperCase();
                  const isTxRefunded =
                    txStatus.includes("REFUND") || txStatus === "REFUNDED";
                  const isTxFailed =
                    txStatus.includes("FAIL") || txStatus === "FAILED";
                  const isTxCancelled =
                    txStatus.includes("CANCEL") || txStatus === "CANCELLED";

                  let rawReason = selectedTx.failureReason || "";
                  if (rawReason === "Amount < ₦50") rawReason = "";

                  if (!rawReason && !isTxFailed && !isTxRefunded && !isTxCancelled) return null;

                  const reasonText =
                    rawReason ||
                    (isTxCancelled
                      ? "Payment cancelled by user"
                      : isTxRefunded
                      ? "Utility provider order failed"
                      : "Transaction processing failed");

                  let refundText = "";
                  if (isTxRefunded) {
                    refundText = "Payment is refunded";
                  } else if (isTxFailed) {
                    const amt = Number(selectedTx.amount || 0);
                    if (amt > 0 && amt < 50) {
                      refundText =
                        "System is not allowed to refund payment below ₦50";
                    } else {
                      refundText = "Payment is not refunded";
                    }
                  }

                  return (
                    <>
                      <DetailRow
                        label="Reason"
                        value={
                          <span className="font-semibold text-rose-600">
                            {reasonText}
                          </span>
                        }
                        last={!refundText}
                      />
                      {refundText && (
                        <DetailRow
                          label="Refund Status"
                          value={
                            <span className="font-semibold text-purple-700">
                              {refundText}
                            </span>
                          }
                          last
                        />
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DetailRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 px-4 py-[15px] text-[14px] ${
        last ? "" : "border-b border-[#F0F0F3]"
      }`}
    >
      <span className="font-normal text-[#9CA3AF]">{label}</span>
      <div className="shrink-0 text-right">{value}</div>
    </div>
  );
}
