"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import DashboardNav, { CN } from "@/features/dashboard-nav/dashboard-nav";
import {
  downloadAllTransactionReceipts,
  downloadTransactionReceipt,
  fetchTransactionById,
  fetchUserTransactions,
  type TransactionDto,
} from "@/services/transactions.api";
import { toast } from "sonner";
import { TableSkeletonRow } from "@/components/global/skelton-loading/skelton";
import { TransactionDetailsModalHeader } from "@/features/dashboard/transaction-details-modal-header";
import { formatLagosModalDate, formatLagosTableDate } from "@/lib/time/lagos";
import { extractElectricityDetails } from "@/lib/payments/electricity-token";
import { CopyTokenButton } from "@/components/payments/copy-token-button";

const AMOUNT_COLOR = "#FF5A5F";

interface Transaction {
  id: string;
  serviceType: string;
  provider: string;
  recipientDetails: string;
  amount: number;
  dateTime: string;
  createdAt?: string;
  status: "success" | "pending" | "failed" | "refunded" | "expired" | "cancelled";
}

function formatTableDate(iso?: string) {
  return formatLagosTableDate(iso);
}

function formatModalDate(iso?: string) {
  return formatLagosModalDate(iso);
}

function normalizeStatus(s?: string): Transaction["status"] {
  const v = (s ?? "").toLowerCase();
  if (v.includes("success")) return "success";
  if (v.includes("cancel")) return "cancelled";
  if (v.includes("expire")) return "expired";
  if (v.includes("fail") || v.includes("error")) return "failed";
  if (v.includes("refund")) return "refunded";
  if (v.includes("pend") || v.includes("initiate")) return "pending";
  return "pending";
}

function statusLabel(status: Transaction["status"]) {
  switch (status) {
    case "success":
      return "SUCCESSFUL";
    case "pending":
      return "PENDING";
    case "failed":
      return "FAILED";
    case "cancelled":
      return "CANCELLED";
    case "refunded":
      return "REFUNDED";
    case "expired":
      return "EXPIRED";
    default:
      return "PENDING";
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "success":
      return "bg-[#E8F5E9] text-[#28A745]";
    case "pending":
      return "bg-[#FFF8E1] text-[#F59E0B]";
    case "failed":
      return "bg-[#FFEBEE] text-[#DC2626]";
    case "cancelled":
      return "bg-[#F3F4F6] text-[#6B7280]";
    case "refunded":
      return "bg-[#E3F2FD] text-[#1E88E5]";
    case "expired":
      return "bg-[#F3F4F6] text-[#6B7280]";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function formatAmount(amount: number) {
  return `₦${Number(amount).toLocaleString("en-NG")}`;
}

function pickRecipient(dto: TransactionDto) {
  const anyDto = dto as Record<string, unknown>;
  const phone = (anyDto.phone ?? anyDto.recipientPhone ?? anyDto.msisdn) as
    | string
    | undefined;
  const meter = (anyDto.meterNumber ?? anyDto.accountNumber) as
    | string
    | undefined;
  const smartcard = (anyDto.smartcardNumber ?? anyDto.cardNumber) as
    | string
    | undefined;
  const reference = (anyDto.reference ?? anyDto.txRef) as string | undefined;

  if (phone) return String(phone);
  if (meter) return `Meter ${String(meter)}`;
  if (smartcard) return `Smartcard ${String(smartcard)}`;
  if (reference) return String(reference);
  return "—";
}

function mapTransaction(dto: TransactionDto): Transaction {
  const type =
    (dto.type as string | undefined) ??
    (dto.serviceType as string | undefined) ??
    "transaction";
  const provider =
    (dto.provider as string | undefined) ??
    (dto.serviceType as string | undefined) ??
    "—";
  const amount =
    typeof dto.amount === "number" ? dto.amount : Number(dto.amount ?? 0);
  const createdAt = dto.createdAt as string | undefined;

  return {
    id: String(dto.id),
    serviceType: String(type).replace(/_/g, " ").toUpperCase(),
    provider: String(provider),
    recipientDetails: pickRecipient(dto),
    amount: Number.isFinite(amount) ? amount : 0,
    dateTime: formatTableDate(createdAt),
    createdAt,
    status: normalizeStatus(dto.status as string | undefined),
  };
}

function getPageItems(current: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: Array<number | "..."> = [];
  const add = (v: number | "...") => {
    if (items[items.length - 1] === v) return;
    items.push(v);
  };

  add(1);
  if (current > 3) add("...");
  for (
    let p = Math.max(2, current - 1);
    p <= Math.min(total - 1, current + 1);
    p++
  )
    add(p);
  if (current < total - 2) add("...");
  add(total);
  return items;
}

export default function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [rows, setRows] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [details, setDetails] = useState<TransactionDto | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [exportingAll, setExportingAll] = useState(false);

  const triggerBrowserDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const typeMap: Record<string, string> = {
    airtime: "AIRTIME",
    data: "DATA",
    electricity: "ELECTRICITY",
    cable: "CABLE",
    education: "EDUCATION",
  };

  useEffect(() => {
    let cancelled = false;
    const run = async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const params: Record<string, string> = {
          limit: "10000",
        };
        if (filterStatus !== "all") params.status = filterStatus.toUpperCase();
        if (filterType !== "all") {
          params.type = typeMap[filterType];
        }
        if (fromDate && toDate) {
          params.from = fromDate;
          params.to = toDate;
        }

        const data = await fetchUserTransactions(params);
        if (cancelled) return;
        setRows(data.transactions.map(mapTransaction));
        if (!silent) setPage(1);
      } catch (e) {
        if (cancelled || silent) return;
        setError(
          e instanceof Error ? e.message : "Failed to load transactions",
        );
        setRows([]);
        setPage(1);
      } finally {
        if (!cancelled && !silent) setLoading(false);
      }
    };

    void run();
    const refresh = window.setInterval(() => {
      void run(true);
    }, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(refresh);
    };
  }, [filterStatus, filterType, fromDate, toDate]);

  const filteredTransactions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((tx) => {
      return (
        tx.serviceType.toLowerCase().includes(q) ||
        tx.provider.toLowerCase().includes(q) ||
        tx.recipientDetails.toLowerCase().includes(q)
      );
    });
  }, [rows, searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  }, [filteredTransactions.length]);

  const currentPage = Math.min(page, totalPages);

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage]);

  useEffect(() => {
    if (!detailsOpen || !detailsId) return;
    let cancelled = false;

    const run = async () => {
      setDetailsLoading(true);
      setDetailsError(null);
      setDetails(null);
      try {
        const tx = await fetchTransactionById(detailsId);
        if (cancelled) return;
        setDetails(tx);
      } catch (e) {
        if (cancelled) return;
        setDetailsError(
          e instanceof Error ? e.message : "Failed to load transaction",
        );
      } finally {
        if (!cancelled) setDetailsLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [detailsOpen, detailsId]);

  const exportDisabled =
    loading ||
    Boolean(error) ||
    filteredTransactions.length === 0 ||
    exportingAll;

  return (
    <DashboardNav title="History">
      <div className="mx-auto max-w-[1580px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* Hero banner — compact height; artwork sits on the right like Figma */}
        <section
          className="relative mb-5 min-h-[200px] overflow-hidden rounded-[24px] px-6 py-7 text-white sm:min-h-[220px] sm:px-9 sm:py-8"
          style={{
            background:
              "linear-gradient(115deg, #010127 0%, #080232 40%, #210154 100%)",
          }}
        >
          <img
            src="/assets/images/history-banner.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[58%] select-none object-cover object-right md:block lg:w-[52%]"
          />

          <div className="relative z-[1] max-w-[480px]">
            <p
              className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: CN.welcomeRed }}
            >
              Ledger
            </p>
            <h2 className="text-[28px] font-bold leading-tight tracking-[-0.03em] sm:text-[36px]">
              Transaction History
            </h2>
            <p className="mt-2.5 text-[15px] text-white/70">
              Review and manage your financial interactions across the ledger.
            </p>
            <button
              type="button"
              disabled={exportDisabled}
              className={[
                "mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full px-6 text-[13px] font-semibold text-white transition",
                exportDisabled
                  ? "cursor-not-allowed bg-white/20 text-white/60"
                  : "shadow-[0_12px_28px_rgba(247,72,89,0.35)] hover:opacity-95",
              ].join(" ")}
              style={exportDisabled ? undefined : { background: CN.gradient }}
              onClick={async () => {
                if (exportingAll) return;
                setExportingAll(true);
                try {
                  const { blob, filename, message } =
                    await downloadAllTransactionReceipts();
                  triggerBrowserDownload(blob, filename);
                  toast.success(message);
                } catch (e) {
                  toast.error(
                    e instanceof Error
                      ? e.message
                      : "Failed to download report",
                  );
                } finally {
                  setExportingAll(false);
                }
              }}
            >
              {exportingAll ? "Preparing…" : "Export Report"}
              {!exportingAll ? <ArrowRight className="h-4 w-4" /> : null}
            </button>
          </div>
        </section>

        {/* Filters */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <Input
              type="text"
              placeholder="Search businesses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[13px] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0 placeholder:text-gray-500"
            />
          </div>

          <div className="relative lg:col-span-2">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[13px] text-[#6B7280] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
            />
          </div>

          <div className="relative lg:col-span-2">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white pl-10 text-[13px] text-[#6B7280] shadow-none focus-visible:border-[#A144F7] focus-visible:ring-0"
            />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-4 pr-10 text-[13px] font-medium text-[#374151] focus:border-[#A144F7] focus:outline-none"
            >
              <option value="all">Service Type</option>
              <option value="airtime">Airtime</option>
              <option value="electricity">Electricity</option>
              <option value="data">Data</option>
              <option value="cable">Cable TV</option>
              <option value="education">Education</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          </div>

          <div className="relative lg:col-span-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-4 pr-10 text-[13px] font-medium text-[#374151] focus:border-[#A144F7] focus:outline-none"
            >
              <option value="all">Status</option>
              <option value="success">Successful</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-[20px] border border-[#E8E8EE] bg-white shadow-[0_8px_24px_rgba(17,17,17,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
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
                ) : error ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-[14px] text-rose-600"
                    >
                      {error}
                    </td>
                  </tr>
                ) : paginatedTransactions.length > 0 ? (
                  paginatedTransactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-b border-[#F0F0F4] last:border-b-0"
                    >
                      <td className="px-5 py-4 text-[14px]  uppercase text-black">
                        {transaction.serviceType}
                      </td>
                      <td className="px-5 py-4 text-[14px] text-black">
                        {transaction.provider}
                      </td>
                      <td className="px-5 py-4 text-[14px]  text-black">
                        {formatAmount(transaction.amount)}
                      </td>
                      <td className="px-5 py-4 text-[13px] whitespace-nowrap text-[#888888]">
                        {transaction.dateTime}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={[
                            "inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase",
                            getStatusColor(transaction.status),
                          ].join(" ")}
                        >
                          {statusLabel(transaction.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            className="text-[#9CA3AF] transition hover:text-[#374151]"
                            aria-label="View"
                            onClick={() => {
                              setDetailsId(transaction.id);
                              setDetailsOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            className="text-[#9CA3AF] transition hover:text-[#374151] disabled:opacity-50"
                            aria-label="Download"
                            disabled={downloadingId === transaction.id}
                            onClick={async () => {
                              if (downloadingId) return;
                              setDownloadingId(transaction.id);
                              try {
                                const { blob, filename, message } =
                                  await downloadTransactionReceipt(
                                    transaction.id,
                                  );
                                triggerBrowserDownload(blob, filename);
                                toast.success(message);
                              } catch (e) {
                                toast.error(
                                  e instanceof Error
                                    ? e.message
                                    : "Failed to download receipt",
                                );
                              } finally {
                                setDownloadingId(null);
                              }
                            }}
                          >
                            <Download className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-[14px] text-[#888888]"
                    >
                      No transactions found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {!loading && !error && filteredTransactions.length > 0 ? (
            <div className="flex flex-col gap-4 border-t border-[#EEEEF2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[13px] text-[#6B7280]">
                Showing{" "}
                <span className="font-semibold text-[#111111]">
                  {(currentPage - 1) * pageSize + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-[#111111]">
                  {Math.min(
                    currentPage * pageSize,
                    filteredTransactions.length,
                  )}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-[#111111]">
                  {filteredTransactions.length}
                </span>{" "}
                Entries
              </div>

              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="grid h-8 w-8 place-items-center rounded-full text-[#6B7280] transition hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {getPageItems(currentPage, totalPages).map((item, idx) =>
                  item === "..." ? (
                    <div
                      key={`ellipsis-${idx}`}
                      className="grid h-8 place-items-center px-1 text-[#9CA3AF]"
                    >
                      …
                    </div>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={[
                        "grid h-8 w-8 place-items-center rounded-full text-[13px] font-semibold transition",
                        item === currentPage
                          ? "text-white shadow-[0_8px_18px_rgba(161,68,247,0.35)]"
                          : "text-[#6B7280] hover:bg-[#F3F4F6]",
                      ].join(" ")}
                      style={
                        item === currentPage
                          ? { background: CN.purple }
                          : undefined
                      }
                      aria-current={item === currentPage ? "page" : undefined}
                    >
                      {item}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="grid h-8 w-8 place-items-center rounded-full text-[#6B7280] transition hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Transaction Details modal */}
      {detailsOpen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111111]/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            setDetailsOpen(false);
            setDetailsId(null);
            setDetails(null);
            setDetailsError(null);
            setDetailsLoading(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-details-title"
        >
          <div
            className="relative w-full max-w-[560px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <TransactionDetailsModalHeader
              onClose={() => {
                setDetailsOpen(false);
                setDetailsId(null);
                setDetails(null);
                setDetailsError(null);
                setDetailsLoading(false);
              }}
            />

            <div className="px-5 pb-6 pt-2">
              {detailsLoading ? (
                <div className="py-10 text-center text-[14px] text-[#888888]">
                  Loading…
                </div>
              ) : detailsError ? (
                <div className="py-4">
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    {detailsError}
                  </div>
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      className="rounded-full px-5 py-2 text-[13px] font-semibold text-white"
                      style={{ background: CN.gradient }}
                      onClick={() => {
                        if (!detailsId) return;
                        setDetailsError(null);
                        setDetailsLoading(true);
                        void fetchTransactionById(detailsId)
                          .then((tx) => setDetails(tx))
                          .catch((e) =>
                            setDetailsError(
                              e instanceof Error
                                ? e.message
                                : "Failed to load transaction",
                            ),
                          )
                          .finally(() => setDetailsLoading(false));
                      }}
                    >
                      Try again
                    </button>
                  </div>
                </div>
              ) : details ? (
                (() => {
                  const anyTx = details as Record<string, unknown>;
                  const phone =
                    (anyTx.phone as string | undefined) ??
                    (anyTx.recipientPhone as string | undefined) ??
                    (anyTx.msisdn as string | undefined);
                  const meterNumber =
                    (anyTx.meterNumber as string | undefined) ??
                    (anyTx.accountNumber as string | undefined);
                  const smartcard =
                    (anyTx.smartcardNumber as string | undefined) ??
                    (anyTx.cardNumber as string | undefined);
                  const provider =
                    (details.provider as string | undefined) ??
                    (details.serviceType as string | undefined) ??
                    (details.type as string | undefined);
                  const service = String(
                    (details.type as string | undefined) ??
                      (details.serviceType as string | undefined) ??
                      "—",
                  ).replace(/_/g, " ");
                  const reference =
                    (details.reference as string | undefined) ?? "—";
                  const status = normalizeStatus(
                    details.status as string | undefined,
                  );

                  const rows: Array<{
                    label: string;
                    value: ReactNode;
                  }> = [
                    {
                      label: "Services",
                      value: (
                        <span className="font-bold uppercase text-black">
                          {service}
                        </span>
                      ),
                    },
                    {
                      label: "Provider",
                      value: (
                        <span className="text-black">
                          {provider ? String(provider) : "—"}
                        </span>
                      ),
                    },
                    {
                      label: "Amount",
                      value: (
                        <span
                          className="font-bold"
                          style={{ color: AMOUNT_COLOR }}
                        >
                          {formatAmount(Number(details.amount ?? 0))}
                        </span>
                      ),
                    },
                    {
                      label: "Date",
                      value: (
                        <span className="text-black">
                          {formatModalDate(
                            details.createdAt as string | undefined,
                          )}
                        </span>
                      ),
                    },
                    {
                      label: "Status",
                      value: (
                        <span
                          className={[
                            "inline-flex rounded-full px-3.5 py-1 text-[11px] font-bold uppercase",
                            getStatusColor(status),
                          ].join(" ")}
                        >
                          {statusLabel(status)}
                        </span>
                      ),
                    },
                  ];

                  if (phone) {
                    rows.push({
                      label: "Phone Number",
                      value: (
                        <span className="break-all text-black">
                          +234 {String(phone)}
                        </span>
                      ),
                    });
                  }
                  const electricity = extractElectricityDetails(details);
                  const effectiveMeterNumber =
                    meterNumber ?? electricity.meterNumber ?? undefined;
                  if (effectiveMeterNumber) {
                    rows.push({
                      label: "Meter Number",
                      value: (
                        <span className="break-all text-black">
                          {String(effectiveMeterNumber)}
                        </span>
                      ),
                    });
                  }
                  if (electricity.customerName) {
                    rows.push({
                      label: "Customer Name",
                      value: (
                        <span className="break-words text-black">
                          {electricity.customerName}
                        </span>
                      ),
                    });
                  }
                  if (electricity.customerAddress) {
                    rows.push({
                      label: "Meter Address",
                      value: (
                        <span className="break-words text-black">
                          {electricity.customerAddress}
                        </span>
                      ),
                    });
                  }
                  if (electricity.token) {
                    rows.push({
                      label: "Electricity Token",
                      value: (
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <span className="break-all font-mono font-bold text-[#6D28D9]">
                            {electricity.token}
                          </span>
                          <CopyTokenButton token={electricity.token} />
                        </div>
                      ),
                    });
                  }
                  if (electricity.units) {
                    rows.push({
                      label: "Units",
                      value: (
                        <span className="break-all text-black">
                          {electricity.units}
                        </span>
                      ),
                    });
                  }
                  if (smartcard) {
                    rows.push({
                      label: "Smartcard",
                      value: (
                        <span className="break-all text-black">
                          {String(smartcard)}
                        </span>
                      ),
                    });
                  }

                  rows.push({
                    label: "Reference",
                    value: (
                      <span className="break-all text-black">
                        {String(reference)}
                      </span>
                    ),
                  });

                  const txStatus = String(details.status || "").toUpperCase();
                  const isTxRefunded = txStatus === "REFUNDED" || txStatus === "REFUND_PENDING";
                  const isTxFailed = txStatus === "FAILED";
                  let rawReason = details.failureReason ? String(details.failureReason) : "";
                  if (rawReason === "Amount < ₦50") rawReason = "";

                  if (rawReason || isTxFailed || isTxRefunded) {
                    const reasonText = rawReason || (isTxRefunded ? "Utility provider order failed" : "Transaction processing failed");
                    rows.push({
                      label: "Reason",
                      value: (
                        <span className="break-words font-semibold text-red-600">
                          {reasonText}
                        </span>
                      ),
                    });

                    let refundText = "";
                    if (isTxRefunded) {
                      refundText = "Payment is refunded";
                    } else if (isTxFailed) {
                      const amt = Number(details.amount || 0);
                      if (amt > 0 && amt < 50) {
                        refundText = "System is not allowed to refund payment below ₦50";
                      } else {
                        refundText = "Payment is not refunded";
                      }
                    }

                    if (refundText) {
                      rows.push({
                        label: "Refund Status",
                        value: (
                          <span className="break-words font-semibold text-purple-700">
                            {refundText}
                          </span>
                        ),
                      });
                    }
                  }

                  return (
                    <div className="overflow-hidden rounded-[14px] border border-[#E5E7EB]">
                      {rows.map((row, index) => (
                        <DetailRow
                          key={row.label}
                          label={row.label}
                          value={row.value}
                          striped={index % 2 === 1}
                          last={index === rows.length - 1}
                        />
                      ))}
                    </div>
                  );
                })()
              ) : (
                <div className="py-10 text-center text-[14px] text-[#888888]">
                  No transaction found.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </DashboardNav>
  );
}

function DetailRow({
  label,
  value,
  last = false,
  striped = false,
}: {
  label: string;
  value: ReactNode;
  last?: boolean;
  striped?: boolean;
}) {
  return (
    <div
      className={[
        "flex items-center justify-between gap-4 px-4 py-[15px] text-[14px]",
        last ? "" : "border-b border-[#F0F0F3]",
        striped ? "bg-[#F9FAFB]" : "bg-white",
      ].join(" ")}
    >
      <span className="font-normal text-[#9CA3AF]">{label}</span>
      <div className="min-w-0 shrink text-right">{value}</div>
    </div>
  );
}
