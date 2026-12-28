import axiosInstance from "@/lib/api/axios-instance";
import { withPaymentCallback } from "@/lib/payments/payment-return";

export type InitiateAirtimePayload = {
  provider: string;
  phone: string;
  amount: number;
  planId?: string;
};

export type InitiateBulkAirtimePayload = {
  provider: string;
  phones: string[];
  amount: number;
  planId?: string;
};

export type InitiateAirtimeResponse = {
  message: string;
  reference: string;
  status?: string;
  batchReference?: string;
  phoneCount?: number;
  amountPerPhone?: number;
  totalAmount?: number;
  paymentUrl?: string;
  authorization_url?: string;
};

/**
 * POST /airtime
 */
export async function initiateAirtimePayment(
  payload: InitiateAirtimePayload,
): Promise<InitiateAirtimeResponse> {
  const { data } = await axiosInstance.post<InitiateAirtimeResponse>(
    "/airtime",
    withPaymentCallback(payload),
  );

  if (!data?.reference) {
    throw new Error(data?.message || "Purchase failed");
  }

  return data;
}

/**
 * POST /airtime/bulk
 */
export async function initiateBulkAirtimePayment(
  payload: InitiateBulkAirtimePayload,
): Promise<InitiateAirtimeResponse> {
  const { data } = await axiosInstance.post<InitiateAirtimeResponse>(
    "/airtime/bulk",
    withPaymentCallback(payload),
  );

  if (!data?.reference && !data?.batchReference) {
    throw new Error(
      data?.message || "Bulk airtime purchase failed",
    );
  }

  return data;
}
