import axiosInstance from "@/lib/api/axios-instance";

const PDF_DOWNLOADED_MESSAGE = "PDF file is downloaded";

function pdfFromDownloadPayload(
  data: any,
  fallbackFilename: string,
): { blob: Blob; filename: string; message: string } {
  const payload = data?.data ?? data;
  const file = payload?.file;
  if (typeof file !== "string" || !file) {
    throw new Error("PDF file is missing from the response.");
  }

  const binary = atob(file);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return {
    blob: new Blob([bytes], { type: "application/pdf" }),
    filename:
      typeof payload?.filename === "string" && payload.filename
        ? payload.filename
        : fallbackFilename,
    message:
      typeof payload?.message === "string" && payload.message
        ? payload.message
        : PDF_DOWNLOADED_MESSAGE,
  };
}

export async function downloadTransactionReceipt(
  id: string,
  options?: { batch?: boolean },
): Promise<{
  blob: Blob;
  filename: string;
  message: string;
}> {
  const res = await axiosInstance.get(`/transactions/${id}/receipt`, {
    silent: true,
    params: options?.batch ? { batch: true } : undefined,
  });

  return pdfFromDownloadPayload(res.data, `receipt-${id}.pdf`);
}

export type TransactionStatus = string;
export type TransactionType = string;

export type TransactionDto = {
  id: string;
  status?: TransactionStatus;
  type?: TransactionType;
  amount?: number;
  createdAt?: string;
  provider?: string | null;
  serviceType?: string | null;
  reference?: string | null;
  failureReason?: string | null;
  [key: string]: unknown;
};

export type GetTransactionsParams = {
  status?: string;
  type?: string;
  from?: string; // ISO date string
  to?: string; // ISO date string
  page?: number;
  limit?: number;
};

export type TransactionsSummary = {
  totalSpend: number;
  successfulCount: number;
  totalTransactions: number;
  lastActivity: {
    id: string;
    status?: string;
    type?: string;
    amount?: number;
    provider?: string | null;
    createdAt?: string;
    date?: string;
  } | null;
};

export type UserTransactionsResponse = {
  transactions: TransactionDto[];
  summary: TransactionsSummary;
};

/**
 * GET /transactions (auth required)
 */
export async function fetchUserTransactions(
  params: GetTransactionsParams = {},
): Promise<UserTransactionsResponse> {
  const { data } = await axiosInstance.get<any>("/transactions", {
    params,
  });

  const maybeArray =
    Array.isArray(data) ? data :
    Array.isArray(data?.data) ? data.data :
    Array.isArray(data?.transactions) ? data.transactions :
    Array.isArray(data?.result) ? data.result :
    [];

  const summaryRaw = data?.summary ?? {};
  const last = summaryRaw?.lastActivity ?? null;

  console.log('[FRONTEND RECEIVED FROM BACKEND API]', {
    endpoint: '/transactions',
    count: maybeArray.length,
    rawBackendStatuses: maybeArray.map((t: any) => ({
      id: t.id,
      reference: t.reference,
      statusFromDB: t.status,
    })),
  });

  return {
    transactions: maybeArray as TransactionDto[],
    summary: {
      totalSpend: Number(summaryRaw.totalSpend ?? 0),
      successfulCount: Number(summaryRaw.successfulCount ?? 0),
      totalTransactions: Number(
        summaryRaw.totalTransactions ?? maybeArray.length ?? 0,
      ),
      lastActivity: last
        ? {
            id: String(last.id ?? ""),
            status: last.status,
            type: last.type,
            amount: last.amount != null ? Number(last.amount) : undefined,
            provider: last.provider ?? null,
            createdAt: last.createdAt ?? last.date,
            date: last.date ?? last.createdAt,
          }
        : null,
    },
  };
}

/**
 * GET /transactions/:id (auth required)
 */
export async function fetchTransactionById(id: string): Promise<TransactionDto | null> {
  if (!id) return null;
  const { data } = await axiosInstance.get<any>(`/transactions/${id}`);

  // Backend may return TransactionDto or wrapper { data: TransactionDto }
  const tx = (data?.data ?? data) as TransactionDto | null | undefined;
  return tx ?? null;
}

export async function downloadAllTransactionReceipts(): Promise<{
  blob: Blob;
  filename: string;
  message: string;
}> {
  const res = await axiosInstance.get(`/transactions/receipts/all`, {
    silent: true,
  });

  return pdfFromDownloadPayload(res.data, `transactions.pdf`);
}

/**
 * ✅ GET /transactions/by-reference/:reference
 * For bulk airtime, also returns `batch` (all per-phone transactions).
 */
export async function fetchTransactionByReference(
  reference: string,
): Promise<TransactionDto | null> {
  if (!reference) return null;

  const { data } = await axiosInstance.get<any>(
    `/transactions/by-reference/${encodeURIComponent(reference)}`,
  );

  const tx = (data?.data ?? data) as TransactionDto | null | undefined;
  if (!tx) return null;

  const batch = Array.isArray(data?.batch) ? data.batch : undefined;
  return {
    ...tx,
    batch,
    batchReference: (data?.batchReference ?? tx.batchReference ?? null) as
      | string
      | null
      | undefined,
  };
}

export async function fetchTransactionsByReference(
  reference: string,
): Promise<{
  transaction: TransactionDto | null;
  batch: TransactionDto[];
  batchReference: string | null;
}> {
  if (!reference) {
    return { transaction: null, batch: [], batchReference: null };
  }

  const { data } = await axiosInstance.get<any>(
    `/transactions/by-reference/${encodeURIComponent(reference)}`,
  );

  const tx = (data?.data ?? data) as TransactionDto | null | undefined;
  const batch = Array.isArray(data?.batch)
    ? (data.batch as TransactionDto[])
    : tx
      ? [tx]
      : [];

  return {
    transaction: tx ?? null,
    batch,
    batchReference: (data?.batchReference as string | null) ?? null,
  };
}

/**
 * ✅ GET /transactions/paystack/:paystackId
 */
export async function fetchTransactionByPaystackId(
  paystackId: string,
): Promise<TransactionDto | null> {
  if (!paystackId) return null;

  const { data } = await axiosInstance.get<any>(
    `/transactions/paystack/${paystackId}`,
  );

  const tx = (data?.data ?? data) as
    | TransactionDto
    | null
    | undefined;

  return tx ?? null;
}

